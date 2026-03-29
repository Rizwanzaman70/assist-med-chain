// Zero Trust Access Control Types

export type ClinicalRole =
  | 'er_doctor'
  | 'triage_nurse'
  | 'physiotherapist'
  | 'psychiatrist'
  | 'admin_staff'
  | 'surgeon'
  | 'gp';

export type ClinicalContext =
  | 'trauma_emergency'
  | 'routine_checkup'
  | 'mental_health_crisis'
  | 'pre_op_assessment'
  | 'medication_review'
  | 'post_op_follow_up';

export type AccessLevel = 'full' | 'partial' | 'denied';

export type PatientDataField =
  | 'demographics'
  | 'allergies'
  | 'current_medications'
  | 'psychiatric_medications'
  | 'vitals'
  | 'imaging'
  | 'active_conditions'
  | 'surgical_history'
  | 'mental_health_notes'
  | 'social_history'
  | 'family_history'
  | 'billing_insurance'
  | 'emergency_contact'
  | 'lab_results'
  | 'referral_history';

export interface FieldPermission {
  field: PatientDataField;
  level: AccessLevel;
  reason: string; // human-readable justification
}

export interface AccessPolicy {
  role: ClinicalRole;
  context: ClinicalContext;
  permissions: FieldPermission[];
  requiresAuditJustification: boolean;
  sensitiveAccessFlag: boolean; // true if this combo is considered unusual
  sensitiveAccessMessage?: string;
}

export interface AccessRequest {
  staffId: string;
  staffName: string;
  role: ClinicalRole;
  context: ClinicalContext;
  patientId: string;
  timestamp: string;
  justification?: string;
}

export interface AuditLogEntry extends AccessRequest {
  id: string;
  fieldsGranted: PatientDataField[];
  fieldsBlocked: PatientDataField[];
  flagged: boolean;
  flagReason?: string;
}

export interface FilteredPatientContext {
  patientId: string;
  accessedBy: AccessRequest;
  permissions: FieldPermission[];
  data: Partial<Record<PatientDataField, unknown>>;
  redactedFields: PatientDataField[];
  partialFields: PatientDataField[];
}

export interface ZeroTrustSession {
  staffId: string;
  staffName: string;
  role: ClinicalRole;
  activeContext: ClinicalContext | null;
  authenticated: boolean;
  sessionStart: string;
  lastActivity: string;
}

// Role metadata for UI display
export interface RoleMetadata {
  role: ClinicalRole;
  label: string;
  description: string;
  accessSummary: string;
  badgeColor: 'blue' | 'green' | 'amber' | 'purple' | 'red' | 'slate';
}

// Context metadata for UI display
export interface ContextMetadata {
  context: ClinicalContext;
  label: string;
  description: string;
  icon: string; // Lucide icon name
}

export const ROLE_METADATA: Record<ClinicalRole, RoleMetadata> = {
  er_doctor: {
    role: 'er_doctor',
    label: 'ER Doctor',
    description: 'Emergency department physician with trauma and acute care expertise',
    accessSummary: 'Clinical data, medications, vitals, imaging, lab results',
    badgeColor: 'blue',
  },
  triage_nurse: {
    role: 'triage_nurse',
    label: 'Triage Nurse',
    description: 'Emergency triage nurse performing initial patient assessment',
    accessSummary: 'Safety data, vitals, allergies, emergency contact',
    badgeColor: 'green',
  },
  physiotherapist: {
    role: 'physiotherapist',
    label: 'Physiotherapist',
    description: 'Physical therapy specialist for rehabilitation and mobility',
    accessSummary: 'Imaging, active conditions, surgical history, vitals',
    badgeColor: 'amber',
  },
  psychiatrist: {
    role: 'psychiatrist',
    label: 'Psychiatrist',
    description: 'Mental health specialist for psychiatric care',
    accessSummary: 'Mental health notes, psychiatric medications, social history',
    badgeColor: 'purple',
  },
  admin_staff: {
    role: 'admin_staff',
    label: 'Admin Staff',
    description: 'Administrative personnel for billing and scheduling',
    accessSummary: 'Billing, insurance, contact information only',
    badgeColor: 'red',
  },
  surgeon: {
    role: 'surgeon',
    label: 'Surgeon',
    description: 'Surgical specialist for pre and post-operative care',
    accessSummary: 'Surgical history, imaging, lab results, clinical data',
    badgeColor: 'blue',
  },
  gp: {
    role: 'gp',
    label: 'General Practitioner',
    description: 'Primary care physician for routine and ongoing care',
    accessSummary: 'Full clinical data, history, medications, imaging',
    badgeColor: 'blue',
  },
};

export const CONTEXT_METADATA: Record<ClinicalContext, ContextMetadata> = {
  trauma_emergency: {
    context: 'trauma_emergency',
    label: 'Trauma Emergency',
    description: 'Emergency response to acute trauma or critical injury',
    icon: 'AlertTriangle',
  },
  routine_checkup: {
    context: 'routine_checkup',
    label: 'Routine Checkup',
    description: 'Scheduled routine patient examination',
    icon: 'Stethoscope',
  },
  mental_health_crisis: {
    context: 'mental_health_crisis',
    label: 'Mental Health Crisis',
    description: 'Urgent psychiatric or mental health emergency',
    icon: 'Brain',
  },
  pre_op_assessment: {
    context: 'pre_op_assessment',
    label: 'Pre-Op Assessment',
    description: 'Pre-operative evaluation and surgical planning',
    icon: 'ClipboardList',
  },
  medication_review: {
    context: 'medication_review',
    label: 'Medication Review',
    description: 'Review and optimization of patient medications',
    icon: 'Pill',
  },
  post_op_follow_up: {
    context: 'post_op_follow_up',
    label: 'Post-Op Follow Up',
    description: 'Post-operative recovery monitoring and care',
    icon: 'Activity',
  },
};
