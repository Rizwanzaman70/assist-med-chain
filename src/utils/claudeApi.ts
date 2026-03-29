import type { PatientContext, SOAPNote, ActionOutputs, DrugInteraction } from '@/types/medical';
import { generateDynamicHypothesis } from './hypothesisGenerator';

// TypeScript interfaces for the hypothesis output
export interface Diagnosis {
  name: string;
  likelihood: number;
  supportingEvidence: string[];
  redFlags: string[];
  keyIndicator: string;
}

export interface HypothesisOutput {
  topDiagnoses: Diagnosis[];
  fullList: Diagnosis[];
  nextSteps: Array<{
    item: string;
    urgency: 'URGENT' | 'ROUTINE' | 'ELECTIVE';
    category: 'investigations' | 'referrals';
  }>;
}

const HYPOTHESIS_DELAY = 3000;

/**
 * Generate hypothesis - Now uses dynamic, context-aware generation
 */
export async function generateHypothesis(
  patientContext: PatientContext,
  soapNote: SOAPNote,
  symptoms: string[],
  includePatientRecord: boolean,
  includeScribeNotes: boolean
): Promise<HypothesisOutput> {
  // Use dynamic hypothesis generator instead of hardcoded responses
  return generateDynamicHypothesis(
    patientContext,
    soapNote,
    symptoms,
    includePatientRecord,
    includeScribeNotes
  );
}

export async function suggestDrugAlternatives(
  patientContext: PatientContext,
  interaction: DrugInteraction
): Promise<Array<{ drug: string; dose: string; whySafer: string; stillWatch: string }>> {
  // Simulate API call
  await delay(2000);

  // In production, this would call Claude with:
  // "A drug interaction has been flagged for this patient. Given their full medication list, 
  // conditions, allergies, and the specific interaction detected, suggest 2-3 safer alternative 
  // medications that achieve the same therapeutic goal. For each alternative: provide the drug name, 
  // standard dose, why it is safer for this specific patient, and any contraindications to still be aware of."

  // Mock response based on warfarin + aspirin interaction
  if (interaction.drug.toLowerCase().includes('warfarin') || interaction.interactsWith.toLowerCase().includes('aspirin')) {
    return [
      {
        drug: 'Apixaban',
        dose: '5mg twice daily',
        whySafer: 'DOACs have lower bleeding risk than warfarin+aspirin combination',
        stillWatch: 'Still monitor for bleeding; avoid with strong CYP3A4 inhibitors'
      },
      {
        drug: 'Rivaroxaban',
        dose: '20mg daily with evening meal',
        whySafer: 'Once-daily dosing; lower intracranial hemorrhage risk than warfarin',
        stillWatch: 'Check renal function; avoid with P-gp/CYP3A4 interactions'
      },
      {
        drug: 'Continue Aspirin alone',
        dose: '81mg daily',
        whySafer: 'Monotherapy may be sufficient for some patients; avoids interaction',
        stillWatch: 'Monitor for GI bleeding; consider PPI prophylaxis'
      }
    ];
  }

  // Generic fallback
  return [
    {
      drug: 'Consult Pharmacy',
      dose: 'N/A',
      whySafer: 'Requires individual patient assessment',
      stillWatch: 'Review all current medications and conditions'
    }
  ];
}

const SIMULATE_DELAY = 2000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateSOAPNote(
  consultationNotes: string,
  patientContext: PatientContext
): Promise<SOAPNote> {
  // Simulate Claude API call with realistic delay
  await delay(SIMULATE_DELAY);

  // In production: POST to /api/claude with prompt + context
  // const response = await fetch('/api/claude', {
  //   method: 'POST',
  //   body: JSON.stringify({
  //     model: 'claude-sonnet-4-20250514',
  //     messages: [{ role: 'user', content: buildSOAPPrompt(consultationNotes, patientContext) }]
  //   })
  // });

  return {
    subjective: `Patient is a ${patientContext.patient.age}-year-old ${patientContext.patient.gender} presenting with worsening shortness of breath over the past 3 days. Reports mild chest tightness but denies fever, cough, or palpitations. Patient has a history of ${patientContext.conditions.map(c => c.name).join(', ')}. Currently taking ${patientContext.medications.map(m => m.name).join(', ')}. Known allergies: ${patientContext.allergies.map(a => a.name).join(', ')}.`,
    
    objective: `Vital Signs: HR 88 bpm (regular), BP 142/90 mmHg, O₂ Sat 96% on room air, Temp 36.8°C.\n\nCardiovascular: S1/S2 normal, irregularly irregular rhythm consistent with atrial fibrillation. No murmurs, gallops, or rubs.\n\nRespiratory: Bilateral air entry, mild bibasilar crackles noted. No wheezing or stridor.\n\nExtremities: Trace bilateral pedal edema. No cyanosis or clubbing.`,
    
    assessment: `1. Atrial Fibrillation — New diagnosis, presenting with dyspnea and irregular rhythm. CHA₂DS₂-VASc score ≥ 2, anticoagulation indicated.\n2. Essential Hypertension — Suboptimally controlled (BP 142/90). May need medication adjustment.\n3. Type 2 Diabetes Mellitus — Stable on current regimen.\n4. Worsening Dyspnea — Likely multifactorial: AF with rapid ventricular response, possible early heart failure. Echocardiogram recommended.\n\n⚠️ SAFETY NOTE: Warfarin initiation requires careful consideration given current Aspirin 81mg therapy — high bleeding risk.`,
    
    plan: `1. Initiate anticoagulation for AF — Considering warfarin (pending drug interaction review and INR monitoring plan).\n2. Refer to Cardiology for echocardiogram and AF management.\n3. Adjust antihypertensive — Increase Lisinopril to 40mg or add amlodipine 5mg.\n4. Labs: CBC, BMP, TSH, BNP, INR baseline.\n5. Patient education on AF, stroke risk, and anticoagulation.\n6. Follow-up in 2 weeks or sooner if symptoms worsen.\n7. Return precautions: chest pain, severe dyspnea, syncope, signs of bleeding.`,
  };
}

export async function generateActionOutputs(
  soapNote: SOAPNote,
  patientContext: PatientContext
): Promise<ActionOutputs> {
  await delay(SIMULATE_DELAY);

  const patientName = patientContext.patient.name;
  const patientAge = patientContext.patient.age;

  return {
    dischargeSummary: `DISCHARGE SUMMARY
══════════════════════════════════════

Patient: ${patientName}
DOB: ${patientContext.patient.birthDate} | Age: ${patientAge}
Visit Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
Provider: Dr. Sarah Chen, Internal Medicine

CHIEF COMPLAINT
Worsening shortness of breath × 3 days

DIAGNOSES
1. Atrial Fibrillation (I48.91) — New diagnosis
2. Essential Hypertension (I10) — Suboptimally controlled
3. Type 2 Diabetes Mellitus (E11.9) — Stable

HOSPITAL COURSE
Patient presented with progressive dyspnea and was found to have new-onset atrial fibrillation with controlled ventricular rate. Vitals notable for BP 142/90 and HR 88 (irregularly irregular). O₂ saturation stable at 96%. Initiated workup including echocardiogram referral and baseline labs.

MEDICATIONS AT DISCHARGE
• Lisinopril 20mg daily (consider uptitration)
• Metformin 500mg twice daily
• Aspirin 81mg daily
• Atorvastatin 40mg daily
• ⚠️ Warfarin — PENDING cardiology review (interaction risk with aspirin)

FOLLOW-UP
• Cardiology referral — within 1 week
• Primary care follow-up — 2 weeks
• Labs: CBC, BMP, TSH, BNP, baseline INR — within 48 hours

RETURN PRECAUTIONS
Seek immediate care for: chest pain, severe shortness of breath, syncope, signs of active bleeding, or neurological changes suggestive of stroke.`,

    referralLetter: `REFERRAL LETTER — CARDIOLOGY
══════════════════════════════════════

Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
From: Dr. Sarah Chen, Internal Medicine
To: Department of Cardiology

RE: ${patientName} (DOB: ${patientContext.patient.birthDate})

Dear Colleague,

I am referring ${patientName}, a ${patientAge}-year-old ${patientContext.patient.gender} with a history of hypertension, Type 2 diabetes, and CKD Stage 2, for evaluation and management of newly diagnosed atrial fibrillation.

CLINICAL SUMMARY
The patient presented with a 3-day history of progressive dyspnea and mild chest tightness. Examination revealed an irregularly irregular rhythm at 88 bpm with BP 142/90 mmHg. Mild bibasilar crackles and trace pedal edema were noted. O₂ saturation was 96% on room air.

REASON FOR REFERRAL
1. New-onset atrial fibrillation — rate vs. rhythm control strategy
2. Echocardiogram to assess LV function and structural heart disease
3. Anticoagulation guidance — CHA₂DS₂-VASc ≥ 2, but patient currently on aspirin with potential warfarin interaction risk
4. Assessment for possible early heart failure

CURRENT MEDICATIONS
${patientContext.medications.map(m => `• ${m.name}`).join('\n')}

RELEVANT ALLERGIES
${patientContext.allergies.map(a => `• ${a.name} (${a.criticality} risk)`).join('\n')}

Your expert evaluation and co-management recommendations would be greatly appreciated. Please do not hesitate to contact me with any questions.

Respectfully,
Dr. Sarah Chen, MD
Internal Medicine`,

    priorAuth: `PRIOR AUTHORIZATION REQUEST
══════════════════════════════════════

Date of Request: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
Requesting Provider: Dr. Sarah Chen, MD — Internal Medicine
NPI: 1234567890

PATIENT INFORMATION
Name: ${patientName}
DOB: ${patientContext.patient.birthDate}
Insurance ID: [PENDING]
Diagnosis: Atrial Fibrillation (ICD-10: I48.91)

MEDICATION REQUESTED
Drug: Warfarin Sodium
Dosage: 5mg initial dose, titrate per INR
Duration: Ongoing with INR monitoring

CLINICAL JUSTIFICATION
${patientName} is a ${patientAge}-year-old ${patientContext.patient.gender} newly diagnosed with atrial fibrillation. CHA₂DS₂-VASc score ≥ 2 indicating high stroke risk requiring anticoagulation therapy. Patient has comorbid hypertension, Type 2 diabetes, and CKD Stage 2.

Warfarin is requested as first-line anticoagulation given the patient's renal function (CKD Stage 2) and the need for dose adjustability with INR monitoring. DOAC alternatives may be considered pending cardiology consultation.

⚠️ NOTE: Patient currently on Aspirin 81mg — concurrent use increases bleeding risk. Cardiology consultation pending for comprehensive anticoagulation strategy.

SUPPORTING DOCUMENTATION
• ECG confirming atrial fibrillation
• Lab results (pending)
• Cardiology referral (pending)

This request is medically necessary to prevent thromboembolic events in a high-risk patient with newly diagnosed atrial fibrillation.`,
  };
}
