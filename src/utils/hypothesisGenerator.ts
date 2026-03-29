/**
 * Dynamic Hypothesis Generator - Context-Aware Differential Diagnosis
 * Generates diagnoses based on ACTUAL patient data, symptoms, and clinical context
 * 
 * FREE TOOL - No paid APIs required
 * Uses rule-based medical logic and patient data analysis
 */

import type { PatientContext, SOAPNote } from '@/types/medical';
import type { Diagnosis, HypothesisOutput } from './claudeApi';

// ============================================================================
// MEDICAL KNOWLEDGE BASE - Symptom to Diagnosis Mapping
// ============================================================================

const SYMPTOM_DIAGNOSIS_MAP: Record<string, Array<{
  name: string;
  likelihood: number;
  evidence: string[];
  redFlags: string[];
  indicator: string;
}>> = {
  'chest pain': [
    {
      name: 'Acute Coronary Syndrome',
      likelihood: 75,
      evidence: ['Chest pain', 'Cardiovascular risk factors', 'Age > 50'],
      redFlags: ['Risk of MI', 'Requires immediate ECG', 'Monitor troponins'],
      indicator: 'Chest pain + risk factors'
    },
    {
      name: 'Costochondritis',
      likelihood: 40,
      evidence: ['Chest wall tenderness', 'Pain with palpation'],
      redFlags: ['Rule out cardiac causes first'],
      indicator: 'Reproducible chest wall pain'
    },
  ],
  'shortness of breath': [
    {
      name: 'Acute Heart Failure',
      likelihood: 70,
      evidence: ['Dyspnea', 'Orthopnea', 'Edema', 'Crackles'],
      redFlags: ['Pulmonary edema risk', 'May need diuresis'],
      indicator: 'Dyspnea + edema + crackles'
    },
    {
      name: 'COPD Exacerbation',
      likelihood: 65,
      evidence: ['Dyspnea', 'Wheezing', 'Smoking history'],
      redFlags: ['Respiratory failure risk', 'May need oxygen'],
      indicator: 'Dyspnea + wheezing + smoking'
    },
  ],
  'fever': [
    {
      name: 'Pneumonia',
      likelihood: 70,
      evidence: ['Fever', 'Cough', 'Crackles', 'Dyspnea'],
      redFlags: ['Sepsis risk', 'Respiratory failure'],
      indicator: 'Fever + cough + crackles'
    },
    {
      name: 'Urinary Tract Infection',
      likelihood: 60,
      evidence: ['Fever', 'Dysuria', 'Frequency'],
      redFlags: ['Sepsis risk', 'Pyelonephritis'],
      indicator: 'Fever + urinary symptoms'
    },
  ],
  'headache': [
    {
      name: 'Migraine',
      likelihood: 60,
      evidence: ['Unilateral headache', 'Photophobia', 'Nausea'],
      redFlags: ['Rule out intracranial pathology'],
      indicator: 'Recurrent unilateral headache'
    },
    {
      name: 'Tension Headache',
      likelihood: 50,
      evidence: ['Bilateral headache', 'Band-like pressure'],
      redFlags: ['Usually benign'],
      indicator: 'Bilateral pressure headache'
    },
  ],
  'abdominal pain': [
    {
      name: 'Appendicitis',
      likelihood: 65,
      evidence: ['RLQ pain', 'Fever', 'Nausea', 'Rebound tenderness'],
      redFlags: ['Perforation risk', 'Requires surgical evaluation'],
      indicator: 'RLQ pain + fever + rebound'
    },
    {
      name: 'Gastroenteritis',
      likelihood: 55,
      evidence: ['Abdominal pain', 'Diarrhea', 'Vomiting'],
      redFlags: ['Dehydration risk'],
      indicator: 'Abdominal pain + diarrhea'
    },
  ],
};

// Condition-based complications
const CONDITION_COMPLICATIONS_MAP: Record<string, Array<{
  name: string;
  likelihood: number;
  evidence: string[];
  redFlags: string[];
}>> = {
  'Type 2 Diabetes': [
    {
      name: 'Diabetic Ketoacidosis',
      likelihood: 30,
      evidence: ['Hyperglycemia', 'Ketones', 'Acidosis'],
      redFlags: ['Life-threatening', 'Requires ICU'],
    },
    {
      name: 'Diabetic Neuropathy',
      likelihood: 50,
      evidence: ['Numbness', 'Tingling', 'Pain in extremities'],
      redFlags: ['Progressive', 'Affects quality of life'],
    },
  ],
  'Hypertension': [
    {
      name: 'Hypertensive Crisis',
      likelihood: 25,
      evidence: ['BP > 180/120', 'End-organ damage'],
      redFlags: ['Stroke risk', 'MI risk', 'Requires immediate treatment'],
    },
  ],
  'Atrial Fibrillation': [
    {
      name: 'Thromboembolic Stroke',
      likelihood: 40,
      evidence: ['AF', 'No anticoagulation', 'CHA₂DS₂-VASc ≥ 2'],
      redFlags: ['High stroke risk', 'Requires anticoagulation'],
    },
  ],
};

// ============================================================================
// DYNAMIC HYPOTHESIS GENERATION
// ============================================================================

/**
 * Generate hypothesis based on ACTUAL patient data and symptoms
 */
export async function generateDynamicHypothesis(
  patientContext: PatientContext,
  soapNote: SOAPNote | null,
  symptoms: string[],
  includePatientRecord: boolean,
  includeScribeNotes: boolean
): Promise<HypothesisOutput> {
  // Simulate processing delay
  await delay(2000);

  const diagnoses: Diagnosis[] = [];

  // 1. Analyze symptoms (PRIMARY)
  if (symptoms.length > 0) {
    symptoms.forEach(symptom => {
      const symptomLower = symptom.toLowerCase();
      
      // Find matching diagnoses for this symptom
      Object.keys(SYMPTOM_DIAGNOSIS_MAP).forEach(key => {
        if (symptomLower.includes(key)) {
          const possibleDiagnoses = SYMPTOM_DIAGNOSIS_MAP[key];
          possibleDiagnoses.forEach(diag => {
            diagnoses.push({
              name: diag.name,
              likelihood: diag.likelihood,
              supportingEvidence: [
                `Symptom: ${symptom}`,
                ...diag.evidence,
              ],
              redFlags: diag.redFlags,
              keyIndicator: diag.indicator,
            });
          });
        }
      });
    });
  }

  // 2. Analyze existing conditions (SECONDARY)
  if (includePatientRecord && patientContext.conditions.length > 0) {
    patientContext.conditions.forEach(condition => {
      // Check for complications of existing conditions
      const complications = CONDITION_COMPLICATIONS_MAP[condition.name] || [];
      complications.forEach(comp => {
        diagnoses.push({
          name: comp.name,
          likelihood: comp.likelihood,
          supportingEvidence: [
            `Existing condition: ${condition.name}`,
            ...comp.evidence,
          ],
          redFlags: comp.redFlags,
          keyIndicator: `Complication of ${condition.name}`,
        });
      });

      // Also consider the existing condition itself
      diagnoses.push({
        name: `${condition.name} - Exacerbation`,
        likelihood: 60,
        supportingEvidence: [
          `Known ${condition.name}`,
          `Status: ${condition.status}`,
          condition.onset ? `Onset: ${condition.onset}` : '',
        ].filter(Boolean),
        redFlags: ['Monitor for progression', 'Review current management'],
        keyIndicator: `Known ${condition.name}`,
      });
    });
  }

  // 3. If no symptoms or conditions, provide general assessment
  if (diagnoses.length === 0) {
    diagnoses.push({
      name: 'General Health Assessment',
      likelihood: 100,
      supportingEvidence: [
        `Patient: ${patientContext.patient.name}, ${patientContext.patient.age} years old`,
        `Gender: ${patientContext.patient.gender}`,
        `${patientContext.conditions.length} known condition(s)`,
        `${patientContext.medications.length} current medication(s)`,
      ],
      redFlags: ['Routine monitoring recommended'],
      keyIndicator: 'Routine checkup',
    });
  }

  // Sort by likelihood
  diagnoses.sort((a, b) => b.likelihood - a.likelihood);

  // Get top 3 diagnoses
  const topDiagnoses = diagnoses.slice(0, 3);

  // Generate next steps based on diagnoses
  const nextSteps = generateNextSteps(topDiagnoses, patientContext);

  return {
    topDiagnoses,
    fullList: diagnoses.slice(0, 5),
    nextSteps,
  };
}

/**
 * Generate appropriate next steps based on diagnoses
 */
function generateNextSteps(
  diagnoses: Diagnosis[],
  patientContext: PatientContext
): HypothesisOutput['nextSteps'] {
  const steps: HypothesisOutput['nextSteps'] = [];

  // Add investigations based on top diagnosis
  const topDiagnosis = diagnoses[0];
  
  if (topDiagnosis.name.includes('Cardiac') || topDiagnosis.name.includes('Heart') || topDiagnosis.name.includes('Angina')) {
    steps.push(
      { item: 'ECG - 12 lead', urgency: 'URGENT', category: 'investigations' },
      { item: 'Troponin levels', urgency: 'URGENT', category: 'investigations' },
      { item: 'Echocardiogram', urgency: 'ROUTINE', category: 'investigations' },
      { item: 'Cardiology consultation', urgency: 'URGENT', category: 'referrals' }
    );
  } else if (topDiagnosis.name.includes('Pneumonia') || topDiagnosis.name.includes('Respiratory')) {
    steps.push(
      { item: 'Chest X-ray', urgency: 'URGENT', category: 'investigations' },
      { item: 'CBC with differential', urgency: 'ROUTINE', category: 'investigations' },
      { item: 'Blood cultures if febrile', urgency: 'URGENT', category: 'investigations' },
      { item: 'Pulmonology consultation if severe', urgency: 'ROUTINE', category: 'referrals' }
    );
  } else if (topDiagnosis.name.includes('Diabetes')) {
    steps.push(
      { item: 'HbA1c level', urgency: 'ROUTINE', category: 'investigations' },
      { item: 'Blood glucose monitoring', urgency: 'ROUTINE', category: 'investigations' },
      { item: 'Endocrinology consultation', urgency: 'ELECTIVE', category: 'referrals' }
    );
  } else if (topDiagnosis.name.includes('Kidney') || topDiagnosis.name.includes('Renal')) {
    steps.push(
      { item: 'Creatinine and eGFR', urgency: 'ROUTINE', category: 'investigations' },
      { item: 'Urinalysis', urgency: 'ROUTINE', category: 'investigations' },
      { item: 'Nephrology consultation', urgency: 'ROUTINE', category: 'referrals' }
    );
  } else {
    // Generic next steps
    steps.push(
      { item: 'Complete blood count (CBC)', urgency: 'ROUTINE', category: 'investigations' },
      { item: 'Basic metabolic panel (BMP)', urgency: 'ROUTINE', category: 'investigations' },
      { item: 'Follow-up in 2 weeks', urgency: 'ROUTINE', category: 'referrals' }
    );
  }

  // Add medication review if patient has multiple medications
  if (patientContext.medications.length >= 3) {
    steps.push({
      item: 'Medication reconciliation and review',
      urgency: 'ROUTINE',
      category: 'investigations'
    });
  }

  // Add allergy consideration if patient has allergies
  if (patientContext.allergies.length > 0) {
    steps.push({
      item: `Review allergies: ${patientContext.allergies.map(a => a.name).join(', ')}`,
      urgency: 'ROUTINE',
      category: 'investigations'
    });
  }

  return steps;
}

/**
 * Delay helper
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================================================
// EXPORT
// ============================================================================

export default {
  generateDynamicHypothesis,
};
