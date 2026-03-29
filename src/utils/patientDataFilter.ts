// Zero Trust Data Filter
// Enforces access policies by filtering raw FHIR data before any agent sees it

import type {
  FilteredPatientContext,
  AccessRequest,
  PatientDataField,
  AccessLevel,
} from '../types/accessControl';
import { getAccessPolicy, getFieldPermission } from './accessPolicy';
import type { PatientContext } from '../types/medical';

// Mapping from PatientContext structure to PatientDataFields
interface FieldMapping {
  field: PatientDataField;
  extractData: (rawData: PatientContext) => unknown;
}

const fieldMappings: FieldMapping[] = [
  {
    field: 'demographics',
    extractData: (data: PatientContext) => ({
      id: data.patient.id,
      name: data.patient.name,
      age: data.patient.age,
      gender: data.patient.gender,
      birthDate: data.patient.birthDate,
    }),
  },
  {
    field: 'allergies',
    extractData: (data: PatientContext) => data.allergies,
  },
  {
    field: 'current_medications',
    extractData: (data: PatientContext) => data.medications,
  },
  {
    field: 'psychiatric_medications',
    extractData: (data: PatientContext) => {
      // Filter medications that might be psychiatric
      // This is a simplified filter - in production, you'd have actual classification
      const psychiatricKeywords = ['SSRI', 'antidepressant', 'antipsychotic', 'benzodiazepine', 'mood stabilizer', 'lithium', 'sertraline', 'fluoxetine', 'paroxetine', 'quetiapine', 'olanzapine', 'risperidone', 'alprazolam', 'lorazepam', 'clonazepam'];
      return data.medications.filter((med) => {
        const medName = med.name.toLowerCase();
        return psychiatricKeywords.some((kw) => medName.includes(kw.toLowerCase()));
      });
    },
  },
  {
    field: 'vitals',
    extractData: (data: PatientContext) => {
      // Extract vitals from encounters if available
      const vitalsData = data.encounters?.map((encounter) => ({
        type: encounter.type,
        date: encounter.date,
        status: encounter.status,
      }));
      return vitalsData || [];
    },
  },
  {
    field: 'imaging',
    extractData: (data: PatientContext) => {
      // Imaging studies from encounters
      const imagingStudies = data.encounters?.filter((enc) =>
        enc.type.toLowerCase().includes('imaging') ||
        enc.type.toLowerCase().includes('x-ray') ||
        enc.type.toLowerCase().includes('ct') ||
        enc.type.toLowerCase().includes('mri') ||
        enc.type.toLowerCase().includes('ultrasound')
      ) || [];
      return imagingStudies.length > 0 ? imagingStudies : null;
    },
  },
  {
    field: 'active_conditions',
    extractData: (data: PatientContext) => data.conditions,
  },
  {
    field: 'surgical_history',
    extractData: (data: PatientContext) => {
      // Filter conditions that indicate surgical history
      const surgicalKeywords = ['surgery', 'surgical', 'operation', 'procedure', 'appendectomy', 'cholecystectomy', 'hysterectomy', 'arthroplasty'];
      return data.conditions.filter((cond) =>
        surgicalKeywords.some((kw) => cond.name.toLowerCase().includes(kw.toLowerCase()))
      );
    },
  },
  {
    field: 'mental_health_notes',
    extractData: (_data: PatientContext) => {
      // Mental health notes would be in a separate sensitive field
      // Return null as this requires special authorization
      return null;
    },
  },
  {
    field: 'social_history',
    extractData: (_data: PatientContext) => {
      // Social history requires special access
      return null;
    },
  },
  {
    field: 'family_history',
    extractData: (_data: PatientContext) => {
      // Family history requires special access
      return null;
    },
  },
  {
    field: 'billing_insurance',
    extractData: (data: PatientContext) => ({
      patientId: data.patient.id,
      // Billing details would typically come from a separate billing system
      billingStatus: 'Active',
    }),
  },
  {
    field: 'emergency_contact',
    extractData: (data: PatientContext) => ({
      patientId: data.patient.id,
      patientName: data.patient.name,
      // Emergency contact would typically be in a separate field
      // For demo, we'll indicate it's available
      available: true,
    }),
  },
  {
    field: 'lab_results',
    extractData: (data: PatientContext) => {
      // Lab results from encounters
      const labEncounters = data.encounters?.filter((enc) =>
        enc.type.toLowerCase().includes('lab') ||
        enc.type.toLowerCase().includes('blood') ||
        enc.type.toLowerCase().includes('test')
      ) || [];
      return labEncounters.length > 0 ? labEncounters : null;
    },
  },
  {
    field: 'referral_history',
    extractData: (data: PatientContext) => {
      // Referrals from encounters
      const referralEncounters = data.encounters?.filter((enc) =>
        enc.type.toLowerCase().includes('referral') ||
        enc.type.toLowerCase().includes('consult')
      ) || [];
      return referralEncounters.length > 0 ? referralEncounters : null;
    },
  },
];

/**
 * Apply partial filtering to sensitive data
 * Strips detailed information while preserving metadata
 */
export function applyPartialFilter(
  field: PatientDataField,
  rawValue: unknown
): unknown {
  if (rawValue === null || rawValue === undefined) {
    return null;
  }

  switch (field) {
    case 'current_medications':
    case 'psychiatric_medications': {
      // Convert full medication list to count only with summary
      const meds = rawValue as Array<{ name: string; status: string }>;
      if (Array.isArray(meds)) {
        return {
          count: meds.length,
          summary: `${meds.length} medication(s) on record`,
          medications: meds.map((m) => m.name),
          detailRestricted: true,
          note: 'Full medication details require elevated access',
        };
      }
      return null;
    }

    case 'mental_health_notes': {
      // Return that notes exist but content is restricted
      return {
        exists: true,
        content: '[Mental health notes restricted - psychiatrist authorization required]',
        summary: 'Mental health documentation exists',
      };
    }

    case 'imaging': {
      // Return count only
      const imaging = rawValue as Array<unknown>;
      if (Array.isArray(imaging)) {
        return {
          count: imaging.length,
          summary: `${imaging.length} imaging study/studies on file`,
          detailRestricted: true,
          note: 'Request full imaging reports from radiology department',
        };
      }
      return {
        count: 0,
        summary: 'No imaging studies on record',
      };
    }

    case 'lab_results': {
      // Return summary only
      const labs = rawValue as Array<unknown>;
      if (Array.isArray(labs)) {
        return {
          count: labs.length,
          summary: `${labs.length} lab result(s) available`,
          detailRestricted: true,
          note: 'Full lab results require physician order',
        };
      }
      return {
        count: 0,
        summary: 'No lab results on record',
      };
    }

    case 'active_conditions': {
      // Return conditions with partial details
      const conditions = rawValue as Array<{ name: string; status: string; onset?: string }>;
      if (Array.isArray(conditions)) {
        return {
          count: conditions.length,
          conditions: conditions.map((c) => ({
            name: c.name,
            status: c.status,
            onsetRestricted: c.onset ? true : undefined,
          })),
          note: 'Onset dates restricted - request from treating physician',
        };
      }
      return null;
    }

    case 'surgical_history': {
      // Return surgical history with count
      const surgeries = rawValue as Array<unknown>;
      if (Array.isArray(surgeries)) {
        return {
          count: surgeries.length,
          summary: `${surgeries.length} surgical procedure(s) in history`,
          detailRestricted: true,
          note: 'Full surgical details require elevated access',
        };
      }
      return {
        count: 0,
        summary: 'No surgical history on record',
      };
    }

    case 'social_history': {
      return {
        content: '[Social history restricted - requires clinical justification]',
        summary: 'Social history documentation exists',
      };
    }

    case 'family_history': {
      return {
        content: '[Family history restricted - requires clinical justification]',
        summary: 'Family history documentation exists',
      };
    }

    case 'vitals': {
      // Return vitals with limited detail
      const vitals = rawValue as Array<unknown>;
      if (Array.isArray(vitals)) {
        return {
          count: vitals.length,
          summary: `${vitals.length} vital sign recording(s) available`,
          detailRestricted: true,
        };
      }
      return null;
    }

    case 'demographics': {
      // Return partial demographics
      const demo = rawValue as {
        id: string;
        name: string;
        age: number;
        gender: string;
        birthDate: string;
      };
      return {
        id: demo.id,
        name: demo.name,
        age: demo.age,
        gender: demo.gender,
        // DOB may be restricted for some roles
        birthDateRestricted: true,
        note: 'Full DOB may require elevated access',
      };
    }

    case 'referral_history': {
      const referrals = rawValue as Array<unknown>;
      if (Array.isArray(referrals)) {
        return {
          count: referrals.length,
          summary: `${referrals.length} referral(s) on record`,
          detailRestricted: true,
        };
      }
      return null;
    }

    default:
      return rawValue;
  }
}

/**
 * Build the filtered patient context based on access policy
 */
export function filterPatientData(
  rawData: PatientContext,
  request: AccessRequest
): FilteredPatientContext {
  const policy = getAccessPolicy(request.role, request.context);

  const filteredData: Partial<Record<PatientDataField, unknown>> = {};
  const redactedFields: PatientDataField[] = [];
  const partialFields: PatientDataField[] = [];

  for (const mapping of fieldMappings) {
    const permission = getFieldPermission(request.role, request.context, mapping.field);
    const rawValue = mapping.extractData(rawData);

    switch (permission.level) {
      case 'full':
        filteredData[mapping.field] = rawValue;
        break;

      case 'partial':
        if (rawValue !== null && rawValue !== undefined) {
          filteredData[mapping.field] = applyPartialFilter(mapping.field, rawValue);
          partialFields.push(mapping.field);
        }
        break;

      case 'denied':
        filteredData[mapping.field] = {
          access: 'denied',
          reason: permission.reason,
        };
        redactedFields.push(mapping.field);
        break;
    }
  }

  return {
    patientId: rawData.patient.id,
    accessedBy: request,
    permissions: policy.permissions,
    data: filteredData,
    redactedFields,
    partialFields,
  };
}

/**
 * Build a Claude API prompt from filtered patient context
 * Clearly marks redacted sections so the AI knows not to hallucinate
 */
export function buildAgentContext(filtered: FilteredPatientContext): string {
  const roleLabel = getRoleDisplayName(filtered.accessedBy.role);
  const contextLabel = getContextDisplayName(filtered.accessedBy.context);

  let context = `ZERO TRUST ACCESS CONTROL - FILTERED PATIENT DATA
===============================================================
Access Level: ${roleLabel} | Context: ${contextLabel}
Session ID: ${filtered.accessedBy.staffId} | Staff: ${filtered.accessedBy.staffName}
Patient ID: ${filtered.patientId}
Timestamp: ${filtered.accessedBy.timestamp}

IMPORTANT: The following patient data has been filtered by zero trust access control.
Only use the data provided below. Do not speculate about or reference redacted fields.
If a field is marked [REDACTED], it means you do not have clearance to view that information.

===============================================================
PATIENT DATA
===============================================================

`;

  // Demographics
  if (filtered.redactedFields.includes('demographics')) {
    context += `[DEMOGRAPHICS - INSUFFICIENT CLEARANCE]
Staff with ${roleLabel} role in ${contextLabel} context do not have clearance for patient demographics.
================================================================================

`;
  } else if (filtered.partialFields.includes('demographics') || filtered.data.demographics) {
    const demo = filtered.data.demographics as Record<string, unknown>;
    context += `[DEMOGRAPHICS - PARTIAL ACCESS]
ID: ${demo.id || 'N/A'}
Name: ${demo.name || 'N/A'}
Age: ${demo.age || 'N/A'}
Gender: ${demo.gender || 'N/A'}
${(demo as Record<string, unknown>).birthDateRestricted ? 'Date of Birth: [RESTRICTED]\n' : ''}${(demo as Record<string, unknown>).note ? `Note: ${(demo as Record<string, unknown>).note}\n` : ''}
================================================================================

`;
  }

  // Allergies
  if (filtered.redactedFields.includes('allergies')) {
    context += `[ALLERGIES - INSUFFICIENT CLEARANCE]
Access to allergy information requires elevated clinical clearance.
================================================================================

`;
  } else if (filtered.data.allergies) {
    const allergies = filtered.data.allergies as Array<{ name: string; criticality: string }>;
    context += `[ALLERGIES - FULL ACCESS]
${allergies.length > 0
        ? allergies.map((a) => `  • ${a.name} (Criticality: ${a.criticality})`).join('\n')
        : '  No known allergies'
      }
================================================================================

`;
  }

  // Current Medications
  if (filtered.redactedFields.includes('current_medications')) {
    context += `[CURRENT MEDICATIONS - INSUFFICIENT CLEARANCE]
Access to current medication list requires elevated clinical clearance.
================================================================================

`;
  } else if (filtered.partialFields.includes('current_medications')) {
    const meds = filtered.data.current_medications as Record<string, unknown>;
    context += `[CURRENT MEDICATIONS - PARTIAL ACCESS]
${meds.note || 'Full medication details require elevated access'}
Count: ${meds.count || 0} medication(s)
Medications: ${(meds.medications as string[])?.join(', ') || 'N/A'}
================================================================================

`;
  } else if (filtered.data.current_medications) {
    const meds = filtered.data.current_medications as Array<{ name: string; status: string }>;
    context += `[CURRENT MEDICATIONS - FULL ACCESS]
${meds.length > 0
        ? meds.map((m) => `  • ${m.name} (Status: ${m.status})`).join('\n')
        : '  No active medications'
      }
================================================================================

`;
  }

  // Psychiatric Medications
  if (filtered.redactedFields.includes('psychiatric_medications')) {
    context += `[PSYCHIATRIC MEDICATIONS - INSUFFICIENT CLEARANCE]
Access to psychiatric medications requires psychiatrist authorization.
================================================================================

`;
  } else if (filtered.partialFields.includes('psychiatric_medications')) {
    const meds = filtered.data.psychiatric_medications as Record<string, unknown>;
    context += `[PSYCHIATRIC MEDICATIONS - PARTIAL ACCESS]
${meds.note || 'Full psychiatric medication details require psychiatrist authorization'}
Count: ${meds.count || 0} medication(s)
================================================================================

`;
  } else if (filtered.data.psychiatric_medications) {
    const meds = filtered.data.psychiatric_medications as Array<unknown>;
    context += `[PSYCHIATRIC MEDICATIONS]
${(meds as Array<unknown>).length > 0 ? '  Psychiatric medications on record (specifics restricted)' : '  No psychiatric medications'}
================================================================================

`;
  }

  // Vitals
  if (filtered.redactedFields.includes('vitals')) {
    context += `[VITALS - INSUFFICIENT CLEARANCE]
Access to vital signs requires clinical authorization.
================================================================================

`;
  } else if (filtered.partialFields.includes('vitals')) {
    const vitals = filtered.data.vitals as Record<string, unknown>;
    context += `[VITALS - PARTIAL ACCESS]
${vitals.note || 'Full vital signs require clinical authorization'}
${vitals.summary || `Available: ${vitals.count || 0} recording(s)`}
================================================================================

`;
  } else if (filtered.data.vitals) {
    const vitals = filtered.data.vitals as Array<Record<string, unknown>>;
    context += `[VITALS]
${vitals.length > 0
        ? vitals.map((v) => `  • ${v.type || 'Vital signs'} - Date: ${v.date || 'N/A'} (${v.status || 'recorded'})`).join('\n')
        : '  No vital signs recorded'
      }
================================================================================

`;
  }

  // Imaging
  if (filtered.redactedFields.includes('imaging')) {
    context += `[IMAGING - INSUFFICIENT CLEARANCE]
Access to imaging studies requires physician authorization.
================================================================================

`;
  } else if (filtered.partialFields.includes('imaging')) {
    const imaging = filtered.data.imaging as Record<string, unknown>;
    context += `[IMAGING - PARTIAL ACCESS]
${imaging.note || 'Request full imaging reports from radiology department'}
${imaging.summary || `Available: ${imaging.count || 0} study(ies)`}
================================================================================

`;
  } else if (filtered.data.imaging) {
    const imaging = filtered.data.imaging as Array<Record<string, unknown>>;
    context += `[IMAGING]
${imaging.length > 0
        ? imaging.map((i) => `  • ${i.type || 'Imaging'} - Date: ${i.date || 'N/A'}`).join('\n')
        : '  No imaging studies on record'
      }
================================================================================

`;
  }

  // Active Conditions
  if (filtered.redactedFields.includes('active_conditions')) {
    context += `[ACTIVE CONDITIONS - INSUFFICIENT CLEARANCE]
Access to active conditions requires clinical authorization.
================================================================================

`;
  } else if (filtered.partialFields.includes('active_conditions')) {
    const conditions = filtered.data.active_conditions as Record<string, unknown>;
    context += `[ACTIVE CONDITIONS - PARTIAL ACCESS]
${(conditions as Record<string, unknown>).note || 'Onset dates restricted'}
Count: ${(conditions as Record<string, unknown>).count || 0} condition(s)
${((conditions as Record<string, unknown>).conditions as Array<Record<string, unknown>>)?.map((c) => `  • ${c.name} (${c.status})`).join('\n') || ''}
================================================================================

`;
  } else if (filtered.data.active_conditions) {
    const conditions = filtered.data.active_conditions as Array<{ name: string; status: string; onset?: string }>;
    context += `[ACTIVE CONDITIONS]
${conditions.length > 0
        ? conditions.map((c) => `  • ${c.name} (Status: ${c.status}${c.onset ? `, Onset: ${c.onset}` : ''})`).join('\n')
        : '  No active conditions'
      }
================================================================================

`;
  }

  // Surgical History
  if (filtered.redactedFields.includes('surgical_history')) {
    context += `[SURGICAL HISTORY - INSUFFICIENT CLEARANCE]
Access to surgical history requires elevated clinical clearance.
================================================================================

`;
  } else if (filtered.partialFields.includes('surgical_history')) {
    const surgery = filtered.data.surgical_history as Record<string, unknown>;
    context += `[SURGICAL HISTORY - PARTIAL ACCESS]
${surgery.note || 'Full surgical details require elevated access'}
${surgery.summary || `Available: ${surgery.count || 0} procedure(s)`}
================================================================================

`;
  } else if (filtered.data.surgical_history) {
    const surgery = filtered.data.surgical_history as Array<unknown>;
    context += `[SURGICAL HISTORY]
${(surgery as Array<unknown>).length > 0
        ? `  ${(surgery as Array<unknown>).length} surgical procedure(s) in history`
        : '  No surgical history'
      }
================================================================================

`;
  }

  // Mental Health Notes
  if (filtered.redactedFields.includes('mental_health_notes')) {
    context += `[MENTAL HEALTH NOTES - INSUFFICIENT CLEARANCE]
Access to mental health documentation requires psychiatrist authorization.
================================================================================

`;
  } else if (filtered.partialFields.includes('mental_health_notes')) {
    const notes = filtered.data.mental_health_notes as Record<string, unknown>;
    context += `[MENTAL HEALTH NOTES - PARTIAL ACCESS]
${notes.content || '[Notes exist - full text restricted]'}
================================================================================

`;
  } else if (filtered.data.mental_health_notes) {
    const notes = filtered.data.mental_health_notes as Record<string, unknown>;
    context += `[MENTAL HEALTH NOTES]
${notes.content || 'Mental health documentation available'}
================================================================================

`;
  }

  // Social History
  if (filtered.redactedFields.includes('social_history')) {
    context += `[SOCIAL HISTORY - INSUFFICIENT CLEARANCE]
Access to social history requires clinical justification.
================================================================================

`;
  } else if (filtered.data.social_history) {
    const history = filtered.data.social_history as Record<string, unknown>;
    context += `[SOCIAL HISTORY]
${history.content || 'Social history documentation available'}
================================================================================

`;
  }

  // Family History
  if (filtered.redactedFields.includes('family_history')) {
    context += `[FAMILY HISTORY - INSUFFICIENT CLEARANCE]
Access to family history requires clinical justification.
================================================================================

`;
  } else if (filtered.data.family_history) {
    const history = filtered.data.family_history as Record<string, unknown>;
    context += `[FAMILY HISTORY]
${history.content || 'Family history documentation available'}
================================================================================

`;
  }

  // Lab Results
  if (filtered.redactedFields.includes('lab_results')) {
    context += `[LAB RESULTS - INSUFFICIENT CLEARANCE]
Access to lab results requires physician order and authorization.
================================================================================

`;
  } else if (filtered.partialFields.includes('lab_results')) {
    const labs = filtered.data.lab_results as Record<string, unknown>;
    context += `[LAB RESULTS - PARTIAL ACCESS]
${labs.note || 'Full lab results require physician order'}
${labs.summary || `Available: ${labs.count || 0} result(s)`}
================================================================================

`;
  } else if (filtered.data.lab_results) {
    const labs = filtered.data.lab_results as Array<Record<string, unknown>>;
    context += `[LAB RESULTS]
${labs.length > 0
        ? labs.map((l) => `  • ${l.type || 'Lab work'} - Date: ${l.date || 'N/A'}`).join('\n')
        : '  No lab results on record'
      }
================================================================================

`;
  }

  // Referral History
  if (filtered.redactedFields.includes('referral_history')) {
    context += `[REFERRAL HISTORY - INSUFFICIENT CLEARANCE]
Access to referral history requires clinical authorization.
================================================================================

`;
  } else if (filtered.partialFields.includes('referral_history')) {
    const referrals = filtered.data.referral_history as Record<string, unknown>;
    context += `[REFERRAL HISTORY - PARTIAL ACCESS]
${referrals.summary || `Available: ${referrals.count || 0} referral(s)`}
================================================================================

`;
  } else if (filtered.data.referral_history) {
    const referrals = filtered.data.referral_history as Array<Record<string, unknown>>;
    context += `[REFERRAL HISTORY]
${referrals.length > 0
        ? referrals.map((r) => `  • ${r.type || 'Referral'} - Date: ${r.date || 'N/A'}`).join('\n')
        : '  No referral history'
      }
================================================================================

`;
  }

  // Billing & Insurance
  if (filtered.redactedFields.includes('billing_insurance')) {
    context += `[BILLING/INSURANCE - INSUFFICIENT CLEARANCE]
Billing information is restricted to administrative staff only.
================================================================================

`;
  } else if (filtered.data.billing_insurance) {
    const billing = filtered.data.billing_insurance as Record<string, unknown>;
    context += `[BILLING/INSURANCE]
Patient ID: ${billing.patientId || 'N/A'}
Status: ${billing.billingStatus || 'N/A'}
================================================================================

`;
  }

  // Emergency Contact
  if (filtered.redactedFields.includes('emergency_contact')) {
    context += `[EMERGENCY CONTACT - INSUFFICIENT CLEARANCE]
Access to emergency contact information requires clinical authorization.
================================================================================

`;
  } else if (filtered.data.emergency_contact) {
    const contact = filtered.data.emergency_contact as Record<string, unknown>;
    context += `[EMERGENCY CONTACT]
Patient: ${contact.patientName || 'N/A'}
Available: ${contact.available ? 'Yes' : 'No'}
================================================================================

`;
  }

  // Summary
  context += `===============================================================
ACCESS SUMMARY
===============================================================
Fields with FULL access: ${filtered.permissions.filter((p) => p.level === 'full').map((p) => p.field).join(', ') || 'None'}
Fields with PARTIAL access: ${filtered.partialFields.join(', ') || 'None'}
Fields REDACTED: ${filtered.redactedFields.join(', ') || 'None'}

===============================================================
END OF PATIENT DATA
===============================================================

IMPORTANT REMINDERS:
- Do NOT speculate about or reference redacted fields
- Do NOT assume information exists in redacted sections
- Only use the data explicitly provided above
- Acknowledge partial access limitations in your response when relevant
`;

  return context;
}

// Helper functions for display names
function getRoleDisplayName(role: string): string {
  const names: Record<string, string> = {
    er_doctor: 'ER Doctor',
    triage_nurse: 'Triage Nurse',
    physiotherapist: 'Physiotherapist',
    psychiatrist: 'Psychiatrist',
    admin_staff: 'Admin Staff',
    surgeon: 'Surgeon',
    gp: 'General Practitioner',
  };
  return names[role] || role;
}

function getContextDisplayName(context: string): string {
  const names: Record<string, string> = {
    trauma_emergency: 'Trauma Emergency',
    routine_checkup: 'Routine Checkup',
    mental_health_crisis: 'Mental Health Crisis',
    pre_op_assessment: 'Pre-Op Assessment',
    medication_review: 'Medication Review',
    post_op_follow_up: 'Post-Op Follow Up',
  };
  return names[context] || context;
}

/**
 * Check if a specific field is accessible at a given level
 */
export function isFieldAccessible(
  filtered: FilteredPatientContext,
  field: PatientDataField,
  minLevel: AccessLevel = 'partial'
): boolean {
  const permission = filtered.permissions.find((p) => p.field === field);
  if (!permission) return false;

  if (minLevel === 'full') {
    return permission.level === 'full';
  }
  return permission.level === 'full' || permission.level === 'partial';
}

/**
 * Get accessibility info for a field
 */
export function getFieldAccessibility(
  filtered: FilteredPatientContext,
  field: PatientDataField
): {
  accessible: boolean;
  level: AccessLevel | null;
  isPartial: boolean;
  reason?: string;
} {
  const permission = filtered.permissions.find((p) => p.field === field);
  if (!permission) {
    return {
      accessible: false,
      level: null,
      isPartial: false,
      reason: 'Field not in access policy',
    };
  }

  return {
    accessible: permission.level !== 'denied',
    level: permission.level,
    isPartial: permission.level === 'partial',
    reason: permission.reason,
  };
}
