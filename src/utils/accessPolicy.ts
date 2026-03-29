// Zero Trust Access Policy Engine
// Policies are encoded directly as typed data structures - no external service required

import type {
  ClinicalRole,
  ClinicalContext,
  AccessLevel,
  PatientDataField,
  FieldPermission,
  AccessPolicy,
} from '../types/accessControl';

// All possible patient data fields
export const ALL_PATIENT_FIELDS: PatientDataField[] = [
  'demographics',
  'allergies',
  'current_medications',
  'psychiatric_medications',
  'vitals',
  'imaging',
  'active_conditions',
  'surgical_history',
  'mental_health_notes',
  'social_history',
  'family_history',
  'billing_insurance',
  'emergency_contact',
  'lab_results',
  'referral_history',
];

// Helper to create a permission with consistent structure
function createPermission(
  field: PatientDataField,
  level: AccessLevel,
  reason: string
): FieldPermission {
  return { field, level, reason };
}

// Policy definitions for each role-context combination
const policies: Record<ClinicalRole, Record<ClinicalContext, FieldPermission[]>> = {
  er_doctor: {
    trauma_emergency: [
      createPermission('demographics', 'full', 'Required for patient identification in emergency'),
      createPermission('allergies', 'full', 'Critical for emergency treatment decisions'),
      createPermission('current_medications', 'full', 'Essential for emergency drug interactions'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist authorization'),
      createPermission('vitals', 'full', 'Core emergency monitoring data'),
      createPermission('imaging', 'full', 'Trauma imaging is primary diagnostic data'),
      createPermission('active_conditions', 'full', 'Required for comprehensive emergency care'),
      createPermission('surgical_history', 'partial', 'Relevant surgical history only - full records on request'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist authorization'),
      createPermission('social_history', 'denied', 'Social history not relevant to emergency trauma care'),
      createPermission('family_history', 'denied', 'Family history not relevant to acute emergency'),
      createPermission('billing_insurance', 'denied', 'Billing information not relevant to emergency care'),
      createPermission('emergency_contact', 'full', 'Required for emergency contact notification'),
      createPermission('lab_results', 'partial', 'Recent critical labs only - full results on request'),
      createPermission('referral_history', 'denied', 'Referral history not relevant to emergency'),
    ],
    routine_checkup: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Essential for safe treatment'),
      createPermission('current_medications', 'full', 'Required for medication management'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist authorization'),
      createPermission('vitals', 'full', 'Core clinical data for routine examination'),
      createPermission('imaging', 'partial', 'Recent imaging studies only'),
      createPermission('active_conditions', 'full', 'Required for comprehensive care'),
      createPermission('surgical_history', 'partial', 'Relevant surgical history only'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist authorization'),
      createPermission('social_history', 'partial', 'Social factors affecting health only'),
      createPermission('family_history', 'denied', 'Family history not routinely required'),
      createPermission('billing_insurance', 'denied', 'Billing information not relevant to clinical care'),
      createPermission('emergency_contact', 'full', 'Required for emergency contact'),
      createPermission('lab_results', 'full', 'Required for comprehensive assessment'),
      createPermission('referral_history', 'denied', 'Referral history not routinely required'),
    ],
    mental_health_crisis: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Essential for safe treatment'),
      createPermission('current_medications', 'full', 'Required for medication management'),
      createPermission('psychiatric_medications', 'partial', 'Psychiatric medications may be accessed with partial details'),
      createPermission('vitals', 'full', 'Core clinical monitoring data'),
      createPermission('imaging', 'denied', 'Imaging not typically relevant to mental health crisis'),
      createPermission('active_conditions', 'full', 'Required for comprehensive mental health assessment'),
      createPermission('surgical_history', 'partial', 'Surgical history relevant to mental health treatment'),
      createPermission('mental_health_notes', 'partial', 'Mental health notes accessible with clinical justification'),
      createPermission('social_history', 'full', 'Critical for mental health crisis intervention'),
      createPermission('family_history', 'denied', 'Family history not immediately relevant'),
      createPermission('billing_insurance', 'denied', 'Billing information not relevant to mental health care'),
      createPermission('emergency_contact', 'full', 'Required for emergency contact during crisis'),
      createPermission('lab_results', 'partial', 'Drug screen and relevant labs only'),
      createPermission('referral_history', 'partial', 'Recent mental health referrals only'),
    ],
    pre_op_assessment: [
      createPermission('demographics', 'full', 'Required for surgical identification'),
      createPermission('allergies', 'full', 'Critical for perioperative safety'),
      createPermission('current_medications', 'full', 'Essential for surgical medication management'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist consultation'),
      createPermission('vitals', 'full', 'Core preoperative assessment data'),
      createPermission('imaging', 'full', 'Surgical planning requires full imaging access'),
      createPermission('active_conditions', 'full', 'Required for surgical risk assessment'),
      createPermission('surgical_history', 'full', 'Critical for surgical planning and risk'),
      createPermission('mental_health_notes', 'denied', 'Mental health clearance obtained separately'),
      createPermission('social_history', 'partial', 'Smoking/alcohol status for anesthesia risk'),
      createPermission('family_history', 'partial', 'Anesthesia complications history only'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for surgical emergency contact'),
      createPermission('lab_results', 'full', 'Full preoperative labs required'),
      createPermission('referral_history', 'partial', 'Surgical referrals only'),
    ],
    medication_review: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Essential for medication safety'),
      createPermission('current_medications', 'full', 'Core purpose of medication review'),
      createPermission('psychiatric_medications', 'partial', 'Psychiatric medications require careful review'),
      createPermission('vitals', 'full', 'Required for medication monitoring'),
      createPermission('imaging', 'partial', 'Recent imaging for medication context'),
      createPermission('active_conditions', 'full', 'Required for medication appropriateness'),
      createPermission('surgical_history', 'partial', 'Recent surgical history for medication context'),
      createPermission('mental_health_notes', 'denied', 'Mental health notes require psychiatrist authorization'),
      createPermission('social_history', 'partial', 'Substance use history for medication safety'),
      createPermission('family_history', 'denied', 'Family history not routinely required'),
      createPermission('billing_insurance', 'denied', 'Billing not relevant to medication review'),
      createPermission('emergency_contact', 'partial', 'Emergency contact for medication adverse events'),
      createPermission('lab_results', 'full', 'Full lab results for medication monitoring'),
      createPermission('referral_history', 'partial', 'Recent medication-related referrals'),
    ],
    post_op_follow_up: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Essential for continued medication safety'),
      createPermission('current_medications', 'full', 'Required for postoperative medication management'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require separate authorization'),
      createPermission('vitals', 'full', 'Core postoperative monitoring data'),
      createPermission('imaging', 'full', 'Postoperative imaging review'),
      createPermission('active_conditions', 'partial', 'Conditions relevant to current episode'),
      createPermission('surgical_history', 'full', 'Critical for postoperative care continuity'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require separate authorization'),
      createPermission('social_history', 'denied', 'Social history not relevant to postoperative follow up'),
      createPermission('family_history', 'denied', 'Family history not relevant to postoperative care'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for postoperative emergency contact'),
      createPermission('lab_results', 'full', 'Postoperative lab monitoring'),
      createPermission('referral_history', 'partial', 'Relevant referrals only'),
    ],
  },

  triage_nurse: {
    trauma_emergency: [
      createPermission('demographics', 'full', 'Required for patient registration'),
      createPermission('allergies', 'full', 'Critical for initial treatment safety'),
      createPermission('current_medications', 'partial', 'Current medications affecting triage assessment'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist'),
      createPermission('vitals', 'full', 'Core triage assessment data'),
      createPermission('imaging', 'denied', 'Imaging requires radiologist order'),
      createPermission('active_conditions', 'partial', 'Conditions affecting triage priority'),
      createPermission('surgical_history', 'denied', 'Surgical history not required for initial triage'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not required for emergency triage'),
      createPermission('family_history', 'denied', 'Family history not required for triage'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for emergency notification'),
      createPermission('lab_results', 'denied', 'Lab results require physician order'),
      createPermission('referral_history', 'denied', 'Referral history not required for triage'),
    ],
    routine_checkup: [
      createPermission('demographics', 'full', 'Required for patient registration'),
      createPermission('allergies', 'full', 'Required for safe nursing care'),
      createPermission('current_medications', 'partial', 'Medications affecting current visit'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist'),
      createPermission('vitals', 'full', 'Core nursing assessment data'),
      createPermission('imaging', 'denied', 'Imaging requires physician order'),
      createPermission('active_conditions', 'partial', 'Conditions relevant to current visit'),
      createPermission('surgical_history', 'denied', 'Full surgical history not required for routine'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not routinely required'),
      createPermission('family_history', 'denied', 'Family history not required for routine'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for emergency contact'),
      createPermission('lab_results', 'denied', 'Lab results require physician order'),
      createPermission('referral_history', 'denied', 'Referral history not required for routine'),
    ],
    mental_health_crisis: [
      createPermission('demographics', 'full', 'Required for patient registration'),
      createPermission('allergies', 'full', 'Required for medication safety'),
      createPermission('current_medications', 'denied', 'Medication data requires physician'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist'),
      createPermission('vitals', 'full', 'Core mental health crisis monitoring'),
      createPermission('imaging', 'denied', 'Imaging requires physician order'),
      createPermission('active_conditions', 'denied', 'Clinical data requires physician'),
      createPermission('surgical_history', 'denied', 'Surgical history not required'),
      createPermission('mental_health_notes', 'denied', 'Mental health notes require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history requires physician assessment'),
      createPermission('family_history', 'denied', 'Family history not required'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for mental health emergency contact'),
      createPermission('lab_results', 'denied', 'Lab results require physician order'),
      createPermission('referral_history', 'denied', 'Referral history not required for crisis'),
    ],
    pre_op_assessment: [
      createPermission('demographics', 'full', 'Required for patient registration'),
      createPermission('allergies', 'full', 'Required for preoperative safety'),
      createPermission('current_medications', 'partial', 'Preoperative medication assessment'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist'),
      createPermission('vitals', 'full', 'Core preoperative nursing assessment'),
      createPermission('imaging', 'denied', 'Imaging requires surgeon order'),
      createPermission('active_conditions', 'partial', 'Conditions affecting preoperative care'),
      createPermission('surgical_history', 'denied', 'Full surgical history requires physician'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history requires physician assessment'),
      createPermission('family_history', 'denied', 'Family history not required'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for surgical emergency contact'),
      createPermission('lab_results', 'denied', 'Lab results require physician order'),
      createPermission('referral_history', 'denied', 'Referral history requires physician'),
    ],
    medication_review: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for medication safety'),
      createPermission('current_medications', 'partial', 'Current medication verification'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist'),
      createPermission('vitals', 'partial', 'Vitals for medication monitoring'),
      createPermission('imaging', 'denied', 'Imaging not required for medication review'),
      createPermission('active_conditions', 'partial', 'Conditions for medication appropriateness'),
      createPermission('surgical_history', 'denied', 'Surgical history not required'),
      createPermission('mental_health_notes', 'denied', 'Mental health notes require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history requires physician'),
      createPermission('family_history', 'denied', 'Family history not required'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'partial', 'Emergency contact for adverse events'),
      createPermission('lab_results', 'denied', 'Lab results require physician order'),
      createPermission('referral_history', 'denied', 'Referral history not required'),
    ],
    post_op_follow_up: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for postoperative medication safety'),
      createPermission('current_medications', 'partial', 'Postoperative medication management'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist'),
      createPermission('vitals', 'full', 'Core postoperative monitoring'),
      createPermission('imaging', 'denied', 'Imaging requires physician order'),
      createPermission('active_conditions', 'partial', 'Conditions relevant to recovery'),
      createPermission('surgical_history', 'denied', 'Surgical history requires physician'),
      createPermission('mental_health_notes', 'denied', 'Mental health notes require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not required'),
      createPermission('family_history', 'denied', 'Family history not required'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for postoperative emergency contact'),
      createPermission('lab_results', 'denied', 'Lab results require physician order'),
      createPermission('referral_history', 'denied', 'Referral history requires physician'),
    ],
  },

  physiotherapist: {
    trauma_emergency: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for treatment safety'),
      createPermission('current_medications', 'partial', 'Medications affecting physical therapy'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications not relevant'),
      createPermission('vitals', 'partial', 'Vitals affecting physical therapy tolerance'),
      createPermission('imaging', 'full', 'Required for rehabilitation planning'),
      createPermission('active_conditions', 'partial', 'Conditions relevant to physical therapy'),
      createPermission('surgical_history', 'partial', 'Recent surgical history for rehab'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not required for rehab'),
      createPermission('family_history', 'denied', 'Family history not relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'partial', 'Emergency contact for therapy sessions'),
      createPermission('lab_results', 'denied', 'Lab results not required for rehab'),
      createPermission('referral_history', 'partial', 'Referral source information'),
    ],
    routine_checkup: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for treatment safety'),
      createPermission('current_medications', 'partial', 'Medications affecting physical therapy'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications not relevant'),
      createPermission('vitals', 'partial', 'Vitals for therapy planning'),
      createPermission('imaging', 'partial', 'Recent imaging for therapy context'),
      createPermission('active_conditions', 'partial', 'Conditions relevant to physical therapy'),
      createPermission('surgical_history', 'denied', 'Surgical history not required for routine'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not required'),
      createPermission('family_history', 'denied', 'Family history not relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'partial', 'Emergency contact for therapy'),
      createPermission('lab_results', 'denied', 'Lab results not required'),
      createPermission('referral_history', 'denied', 'Referral history not required'),
    ],
    mental_health_crisis: [
      createPermission('demographics', 'partial', 'Patient identification only'),
      createPermission('allergies', 'full', 'Required for physical therapy safety'),
      createPermission('current_medications', 'denied', 'Medication data requires physician'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications not relevant'),
      createPermission('vitals', 'denied', 'Vitals require physician authorization'),
      createPermission('imaging', 'denied', 'Imaging not relevant to mental health'),
      createPermission('active_conditions', 'denied', 'Clinical data requires physician'),
      createPermission('surgical_history', 'denied', 'Surgical history not required'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history requires physician'),
      createPermission('family_history', 'denied', 'Family history not relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'denied', 'Emergency contact requires physician'),
      createPermission('lab_results', 'denied', 'Lab results require physician'),
      createPermission('referral_history', 'denied', 'Referral history not required'),
    ],
    pre_op_assessment: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for preoperative PT assessment'),
      createPermission('current_medications', 'partial', 'Medications affecting preoperative function'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications not relevant'),
      createPermission('vitals', 'partial', 'Vitals for preoperative PT assessment'),
      createPermission('imaging', 'full', 'Required for surgical PT planning'),
      createPermission('active_conditions', 'partial', 'Conditions for preoperative PT'),
      createPermission('surgical_history', 'partial', 'Relevant surgical history for PT'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not required'),
      createPermission('family_history', 'denied', 'Family history not relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'partial', 'Emergency contact for preoperative PT'),
      createPermission('lab_results', 'denied', 'Lab results require physician'),
      createPermission('referral_history', 'partial', 'Referral information for PT'),
    ],
    medication_review: [
      createPermission('demographics', 'partial', 'Patient identification only'),
      createPermission('allergies', 'full', 'Required for medication safety in PT'),
      createPermission('current_medications', 'partial', 'Medications affecting PT'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications not relevant'),
      createPermission('vitals', 'denied', 'Vitals require physician authorization'),
      createPermission('imaging', 'partial', 'Imaging for PT context'),
      createPermission('active_conditions', 'partial', 'Conditions relevant to PT'),
      createPermission('surgical_history', 'denied', 'Surgical history not required'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not required'),
      createPermission('family_history', 'denied', 'Family history not relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'denied', 'Emergency contact requires authorization'),
      createPermission('lab_results', 'denied', 'Lab results require physician'),
      createPermission('referral_history', 'denied', 'Referral history not required'),
    ],
    post_op_follow_up: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for postoperative PT safety'),
      createPermission('current_medications', 'partial', 'Medications affecting postoperative PT'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications not relevant'),
      createPermission('vitals', 'partial', 'Vitals for postoperative PT monitoring'),
      createPermission('imaging', 'full', 'Required for postoperative PT planning'),
      createPermission('active_conditions', 'partial', 'Conditions for postoperative recovery'),
      createPermission('surgical_history', 'partial', 'Surgical details for PT recovery'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not required'),
      createPermission('family_history', 'denied', 'Family history not relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'partial', 'Emergency contact for PT sessions'),
      createPermission('lab_results', 'denied', 'Lab results require physician'),
      createPermission('referral_history', 'partial', 'Referral information for PT'),
    ],
  },

  psychiatrist: {
    trauma_emergency: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for medication safety'),
      createPermission('current_medications', 'full', 'Required for psychiatric emergency care'),
      createPermission('psychiatric_medications', 'full', 'Core psychiatric medication management'),
      createPermission('vitals', 'partial', 'Vitals for medication monitoring'),
      createPermission('imaging', 'denied', 'Imaging not relevant to psychiatric emergency'),
      createPermission('active_conditions', 'full', 'Required for psychiatric assessment'),
      createPermission('surgical_history', 'denied', 'Surgical history not relevant'),
      createPermission('mental_health_notes', 'full', 'Core psychiatric documentation'),
      createPermission('social_history', 'partial', 'Social factors in psychiatric emergency'),
      createPermission('family_history', 'partial', 'Family psychiatric history relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for psychiatric emergency contact'),
      createPermission('lab_results', 'partial', 'Drug screen and relevant labs'),
      createPermission('referral_history', 'partial', 'Mental health referral history'),
    ],
    routine_checkup: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for medication safety'),
      createPermission('current_medications', 'full', 'Required for psychiatric medication management'),
      createPermission('psychiatric_medications', 'full', 'Core psychiatric medication review'),
      createPermission('vitals', 'partial', 'Vitals for medication monitoring'),
      createPermission('imaging', 'denied', 'Imaging not typically relevant'),
      createPermission('active_conditions', 'partial', 'Conditions relevant to psychiatry'),
      createPermission('surgical_history', 'denied', 'Surgical history not typically relevant'),
      createPermission('mental_health_notes', 'full', 'Core psychiatric documentation'),
      createPermission('social_history', 'full', 'Critical for psychiatric assessment'),
      createPermission('family_history', 'partial', 'Family psychiatric history relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for psychiatric care'),
      createPermission('lab_results', 'partial', 'Medication monitoring labs'),
      createPermission('referral_history', 'partial', 'Mental health referral history'),
    ],
    mental_health_crisis: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for medication safety in crisis'),
      createPermission('current_medications', 'full', 'Required for psychiatric crisis intervention'),
      createPermission('psychiatric_medications', 'full', 'Core psychiatric crisis medication management'),
      createPermission('vitals', 'full', 'Core monitoring in mental health crisis'),
      createPermission('imaging', 'denied', 'Imaging not relevant to mental health crisis'),
      createPermission('active_conditions', 'partial', 'Conditions affecting mental health crisis'),
      createPermission('surgical_history', 'denied', 'Surgical history not relevant'),
      createPermission('mental_health_notes', 'full', 'Core psychiatric crisis documentation'),
      createPermission('social_history', 'full', 'Critical social factors in crisis'),
      createPermission('family_history', 'full', 'Family history relevant to crisis'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for crisis intervention contact'),
      createPermission('lab_results', 'partial', 'Drug screen and crisis labs'),
      createPermission('referral_history', 'full', 'Full mental health referral history'),
    ],
    pre_op_assessment: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for anesthesia safety'),
      createPermission('current_medications', 'full', 'Required for surgical psychiatric clearance'),
      createPermission('psychiatric_medications', 'full', 'Core for surgical psychiatric assessment'),
      createPermission('vitals', 'partial', 'Vitals for medication monitoring'),
      createPermission('imaging', 'denied', 'Imaging not relevant to psychiatry'),
      createPermission('active_conditions', 'partial', 'Psychiatric conditions affecting surgery'),
      createPermission('surgical_history', 'denied', 'Surgical history not relevant'),
      createPermission('mental_health_notes', 'full', 'Mental health clearance documentation'),
      createPermission('social_history', 'partial', 'Social factors for surgical clearance'),
      createPermission('family_history', 'denied', 'Family history not relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'partial', 'Emergency contact for surgical psychiatry'),
      createPermission('lab_results', 'denied', 'Lab results not required for psychiatry'),
      createPermission('referral_history', 'partial', 'Mental health referral history'),
    ],
    medication_review: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for medication safety'),
      createPermission('current_medications', 'full', 'Required for psychiatric medication review'),
      createPermission('psychiatric_medications', 'full', 'Core psychiatric medication management'),
      createPermission('vitals', 'full', 'Required for psychiatric medication monitoring'),
      createPermission('imaging', 'denied', 'Imaging not relevant to medication review'),
      createPermission('active_conditions', 'full', 'Required for medication appropriateness'),
      createPermission('surgical_history', 'denied', 'Surgical history not relevant'),
      createPermission('mental_health_notes', 'full', 'Core psychiatric medication documentation'),
      createPermission('social_history', 'full', 'Critical for psychiatric medication decisions'),
      createPermission('family_history', 'partial', 'Family medication history relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for medication adverse events'),
      createPermission('lab_results', 'full', 'Therapeutic drug monitoring'),
      createPermission('referral_history', 'partial', 'Medication-related referrals'),
    ],
    post_op_follow_up: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for postoperative medication safety'),
      createPermission('current_medications', 'full', 'Required for postoperative psychiatric care'),
      createPermission('psychiatric_medications', 'full', 'Core postoperative psychiatric medication'),
      createPermission('vitals', 'partial', 'Vitals for medication monitoring'),
      createPermission('imaging', 'denied', 'Imaging not relevant'),
      createPermission('active_conditions', 'partial', 'Conditions for postoperative psychiatry'),
      createPermission('surgical_history', 'denied', 'Surgical history not relevant'),
      createPermission('mental_health_notes', 'full', 'Core postoperative psychiatric notes'),
      createPermission('social_history', 'partial', 'Social factors affecting recovery'),
      createPermission('family_history', 'denied', 'Family history not relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'partial', 'Emergency contact for postoperative psychiatry'),
      createPermission('lab_results', 'denied', 'Lab results require physician order'),
      createPermission('referral_history', 'partial', 'Mental health referral history'),
    ],
  },

  admin_staff: {
    trauma_emergency: [
      createPermission('demographics', 'partial', 'Name and DOB only for registration'),
      createPermission('allergies', 'denied', 'Clinical data requires medical staff'),
      createPermission('current_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('psychiatric_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('vitals', 'denied', 'Clinical data requires medical staff'),
      createPermission('imaging', 'denied', 'Clinical data requires medical staff'),
      createPermission('active_conditions', 'denied', 'Clinical data requires medical staff'),
      createPermission('surgical_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('mental_health_notes', 'denied', 'Clinical data requires medical staff'),
      createPermission('social_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('family_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('billing_insurance', 'full', 'Required for emergency billing setup'),
      createPermission('emergency_contact', 'full', 'Required for emergency contact information'),
      createPermission('lab_results', 'denied', 'Clinical data requires medical staff'),
      createPermission('referral_history', 'denied', 'Clinical data requires medical staff'),
    ],
    routine_checkup: [
      createPermission('demographics', 'partial', 'Name and DOB only for registration'),
      createPermission('allergies', 'denied', 'Clinical data requires medical staff'),
      createPermission('current_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('psychiatric_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('vitals', 'denied', 'Clinical data requires medical staff'),
      createPermission('imaging', 'denied', 'Clinical data requires medical staff'),
      createPermission('active_conditions', 'denied', 'Clinical data requires medical staff'),
      createPermission('surgical_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('mental_health_notes', 'denied', 'Clinical data requires medical staff'),
      createPermission('social_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('family_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('billing_insurance', 'full', 'Required for routine visit billing'),
      createPermission('emergency_contact', 'full', 'Required for contact information'),
      createPermission('lab_results', 'denied', 'Clinical data requires medical staff'),
      createPermission('referral_history', 'denied', 'Clinical data requires medical staff'),
    ],
    mental_health_crisis: [
      createPermission('demographics', 'partial', 'Name and DOB only for registration'),
      createPermission('allergies', 'denied', 'Clinical data requires medical staff'),
      createPermission('current_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('psychiatric_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('vitals', 'denied', 'Clinical data requires medical staff'),
      createPermission('imaging', 'denied', 'Clinical data requires medical staff'),
      createPermission('active_conditions', 'denied', 'Clinical data requires medical staff'),
      createPermission('surgical_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('mental_health_notes', 'denied', 'Clinical data requires medical staff'),
      createPermission('social_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('family_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('billing_insurance', 'full', 'Required for mental health billing'),
      createPermission('emergency_contact', 'full', 'Required for emergency contact'),
      createPermission('lab_results', 'denied', 'Clinical data requires medical staff'),
      createPermission('referral_history', 'denied', 'Clinical data requires medical staff'),
    ],
    pre_op_assessment: [
      createPermission('demographics', 'partial', 'Name and DOB only for registration'),
      createPermission('allergies', 'denied', 'Clinical data requires medical staff'),
      createPermission('current_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('psychiatric_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('vitals', 'denied', 'Clinical data requires medical staff'),
      createPermission('imaging', 'denied', 'Clinical data requires medical staff'),
      createPermission('active_conditions', 'denied', 'Clinical data requires medical staff'),
      createPermission('surgical_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('mental_health_notes', 'denied', 'Clinical data requires medical staff'),
      createPermission('social_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('family_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('billing_insurance', 'full', 'Required for surgical billing'),
      createPermission('emergency_contact', 'full', 'Required for surgical contact'),
      createPermission('lab_results', 'denied', 'Clinical data requires medical staff'),
      createPermission('referral_history', 'denied', 'Clinical data requires medical staff'),
    ],
    medication_review: [
      createPermission('demographics', 'partial', 'Name and DOB only for registration'),
      createPermission('allergies', 'denied', 'Clinical data requires medical staff'),
      createPermission('current_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('psychiatric_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('vitals', 'denied', 'Clinical data requires medical staff'),
      createPermission('imaging', 'denied', 'Clinical data requires medical staff'),
      createPermission('active_conditions', 'denied', 'Clinical data requires medical staff'),
      createPermission('surgical_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('mental_health_notes', 'denied', 'Clinical data requires medical staff'),
      createPermission('social_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('family_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('billing_insurance', 'full', 'Required for medication billing'),
      createPermission('emergency_contact', 'full', 'Required for medication contact'),
      createPermission('lab_results', 'denied', 'Clinical data requires medical staff'),
      createPermission('referral_history', 'denied', 'Clinical data requires medical staff'),
    ],
    post_op_follow_up: [
      createPermission('demographics', 'partial', 'Name and DOB only for registration'),
      createPermission('allergies', 'denied', 'Clinical data requires medical staff'),
      createPermission('current_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('psychiatric_medications', 'denied', 'Clinical data requires medical staff'),
      createPermission('vitals', 'denied', 'Clinical data requires medical staff'),
      createPermission('imaging', 'denied', 'Clinical data requires medical staff'),
      createPermission('active_conditions', 'denied', 'Clinical data requires medical staff'),
      createPermission('surgical_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('mental_health_notes', 'denied', 'Clinical data requires medical staff'),
      createPermission('social_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('family_history', 'denied', 'Clinical data requires medical staff'),
      createPermission('billing_insurance', 'full', 'Required for postoperative billing'),
      createPermission('emergency_contact', 'full', 'Required for postoperative contact'),
      createPermission('lab_results', 'denied', 'Clinical data requires medical staff'),
      createPermission('referral_history', 'denied', 'Clinical data requires medical staff'),
    ],
  },

  surgeon: {
    trauma_emergency: [
      createPermission('demographics', 'full', 'Required for surgical identification'),
      createPermission('allergies', 'full', 'Critical for surgical safety'),
      createPermission('current_medications', 'full', 'Essential for surgical medication management'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist consultation'),
      createPermission('vitals', 'full', 'Core surgical monitoring data'),
      createPermission('imaging', 'full', 'Required for surgical decision making'),
      createPermission('active_conditions', 'full', 'Required for surgical risk assessment'),
      createPermission('surgical_history', 'partial', 'Recent surgical history only'),
      createPermission('mental_health_notes', 'denied', 'Mental health clearance obtained separately'),
      createPermission('social_history', 'denied', 'Social history not relevant to emergency surgery'),
      createPermission('family_history', 'denied', 'Family history not relevant to emergency'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for surgical emergency contact'),
      createPermission('lab_results', 'partial', 'Critical labs only'),
      createPermission('referral_history', 'denied', 'Referral history not relevant'),
    ],
    routine_checkup: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for safe treatment'),
      createPermission('current_medications', 'full', 'Required for medication management'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist'),
      createPermission('vitals', 'full', 'Core clinical data'),
      createPermission('imaging', 'partial', 'Recent imaging for context'),
      createPermission('active_conditions', 'full', 'Required for comprehensive care'),
      createPermission('surgical_history', 'partial', 'Relevant surgical history only'),
      createPermission('mental_health_notes', 'denied', 'Mental health notes require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not typically required'),
      createPermission('family_history', 'denied', 'Family history not typically required'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for emergency contact'),
      createPermission('lab_results', 'partial', 'Recent labs only'),
      createPermission('referral_history', 'denied', 'Referral history not typically required'),
    ],
    mental_health_crisis: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for medication safety'),
      createPermission('current_medications', 'partial', 'Current medications for surgical context'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist'),
      createPermission('vitals', 'partial', 'Vitals for mental health context'),
      createPermission('imaging', 'denied', 'Imaging not relevant to mental health'),
      createPermission('active_conditions', 'partial', 'Conditions affecting mental health'),
      createPermission('surgical_history', 'denied', 'Surgical history not relevant'),
      createPermission('mental_health_notes', 'denied', 'Mental health notes require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history requires physician'),
      createPermission('family_history', 'denied', 'Family history not relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'partial', 'Emergency contact if needed'),
      createPermission('lab_results', 'denied', 'Lab results require physician'),
      createPermission('referral_history', 'denied', 'Referral history not relevant'),
    ],
    pre_op_assessment: [
      createPermission('demographics', 'full', 'Required for surgical identification'),
      createPermission('allergies', 'full', 'Critical for perioperative safety'),
      createPermission('current_medications', 'full', 'Essential for surgical medication management'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist consultation'),
      createPermission('vitals', 'full', 'Core preoperative assessment data'),
      createPermission('imaging', 'full', 'Required for surgical planning'),
      createPermission('active_conditions', 'full', 'Required for surgical risk assessment'),
      createPermission('surgical_history', 'full', 'Critical for surgical planning and risk'),
      createPermission('mental_health_notes', 'denied', 'Mental health clearance obtained separately'),
      createPermission('social_history', 'partial', 'Smoking/alcohol status for anesthesia'),
      createPermission('family_history', 'partial', 'Anesthesia complications history'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for surgical emergency contact'),
      createPermission('lab_results', 'full', 'Full preoperative labs required'),
      createPermission('referral_history', 'partial', 'Surgical referrals only'),
    ],
    medication_review: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for medication safety'),
      createPermission('current_medications', 'full', 'Required for surgical medication management'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist'),
      createPermission('vitals', 'full', 'Required for medication monitoring'),
      createPermission('imaging', 'partial', 'Recent imaging for context'),
      createPermission('active_conditions', 'full', 'Required for medication appropriateness'),
      createPermission('surgical_history', 'partial', 'Recent surgical context'),
      createPermission('mental_health_notes', 'denied', 'Mental health notes require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not required'),
      createPermission('family_history', 'denied', 'Family history not required'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'partial', 'Emergency contact for medication adverse events'),
      createPermission('lab_results', 'full', 'Full lab results for medication monitoring'),
      createPermission('referral_history', 'denied', 'Referral history not required'),
    ],
    post_op_follow_up: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for postoperative medication safety'),
      createPermission('current_medications', 'full', 'Required for postoperative medication management'),
      createPermission('psychiatric_medications', 'denied', 'Psychiatric medications require psychiatrist'),
      createPermission('vitals', 'full', 'Core postoperative monitoring data'),
      createPermission('imaging', 'full', 'Postoperative imaging review'),
      createPermission('active_conditions', 'partial', 'Conditions relevant to current episode'),
      createPermission('surgical_history', 'full', 'Critical for postoperative care continuity'),
      createPermission('mental_health_notes', 'denied', 'Mental health records require psychiatrist'),
      createPermission('social_history', 'denied', 'Social history not relevant'),
      createPermission('family_history', 'denied', 'Family history not relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for postoperative emergency contact'),
      createPermission('lab_results', 'full', 'Postoperative lab monitoring'),
      createPermission('referral_history', 'partial', 'Relevant referrals only'),
    ],
  },

  gp: {
    trauma_emergency: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Essential for treatment safety'),
      createPermission('current_medications', 'full', 'Required for emergency medication management'),
      createPermission('psychiatric_medications', 'partial', 'Psychiatric medications with caution'),
      createPermission('vitals', 'full', 'Core emergency monitoring'),
      createPermission('imaging', 'full', 'Emergency imaging access'),
      createPermission('active_conditions', 'full', 'Required for comprehensive emergency care'),
      createPermission('surgical_history', 'full', 'Required for emergency surgical context'),
      createPermission('mental_health_notes', 'partial', 'Mental health notes with clinical justification'),
      createPermission('social_history', 'partial', 'Social factors in emergency'),
      createPermission('family_history', 'partial', 'Family history relevant to emergency'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for emergency contact'),
      createPermission('lab_results', 'full', 'Required for emergency assessment'),
      createPermission('referral_history', 'partial', 'Recent referrals for context'),
    ],
    routine_checkup: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Essential for safe treatment'),
      createPermission('current_medications', 'full', 'Required for medication management'),
      createPermission('psychiatric_medications', 'full', 'Primary care psychiatric medication management'),
      createPermission('vitals', 'full', 'Core clinical data'),
      createPermission('imaging', 'full', 'Full imaging access for primary care'),
      createPermission('active_conditions', 'full', 'Required for comprehensive primary care'),
      createPermission('surgical_history', 'full', 'Required for complete patient history'),
      createPermission('mental_health_notes', 'full', 'Primary care mental health documentation'),
      createPermission('social_history', 'full', 'Critical for comprehensive primary care'),
      createPermission('family_history', 'full', 'Required for complete patient history'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for emergency contact'),
      createPermission('lab_results', 'full', 'Required for comprehensive assessment'),
      createPermission('referral_history', 'full', 'Required for care coordination'),
    ],
    mental_health_crisis: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for medication safety'),
      createPermission('current_medications', 'full', 'Required for mental health crisis intervention'),
      createPermission('psychiatric_medications', 'full', 'Core psychiatric medication management'),
      createPermission('vitals', 'full', 'Core monitoring in mental health crisis'),
      createPermission('imaging', 'partial', 'Imaging for medical clearance'),
      createPermission('active_conditions', 'full', 'Required for mental health assessment'),
      createPermission('surgical_history', 'partial', 'Surgical history relevant to mental health'),
      createPermission('mental_health_notes', 'full', 'Core mental health documentation'),
      createPermission('social_history', 'full', 'Critical social factors in crisis'),
      createPermission('family_history', 'full', 'Family psychiatric history relevant'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for crisis intervention contact'),
      createPermission('lab_results', 'partial', 'Drug screen and crisis labs'),
      createPermission('referral_history', 'partial', 'Mental health referral history'),
    ],
    pre_op_assessment: [
      createPermission('demographics', 'full', 'Required for surgical identification'),
      createPermission('allergies', 'full', 'Critical for preoperative safety'),
      createPermission('current_medications', 'full', 'Essential for surgical medication management'),
      createPermission('psychiatric_medications', 'partial', 'Psychiatric medications with consultation'),
      createPermission('vitals', 'full', 'Core preoperative assessment data'),
      createPermission('imaging', 'full', 'Required for surgical planning'),
      createPermission('active_conditions', 'full', 'Required for surgical risk assessment'),
      createPermission('surgical_history', 'full', 'Critical for surgical planning'),
      createPermission('mental_health_notes', 'partial', 'Mental health clearance for surgery'),
      createPermission('social_history', 'full', 'Required for anesthesia risk assessment'),
      createPermission('family_history', 'full', 'Required for surgical risk assessment'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for surgical emergency contact'),
      createPermission('lab_results', 'full', 'Full preoperative labs'),
      createPermission('referral_history', 'full', 'Required for surgical referrals'),
    ],
    medication_review: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Essential for medication safety'),
      createPermission('current_medications', 'full', 'Core purpose of medication review'),
      createPermission('psychiatric_medications', 'full', 'Primary care psychiatric medication review'),
      createPermission('vitals', 'full', 'Required for medication monitoring'),
      createPermission('imaging', 'full', 'Recent imaging for medication context'),
      createPermission('active_conditions', 'full', 'Required for medication appropriateness'),
      createPermission('surgical_history', 'partial', 'Recent surgical context'),
      createPermission('mental_health_notes', 'full', 'Mental health notes for medication decisions'),
      createPermission('social_history', 'full', 'Substance use for medication safety'),
      createPermission('family_history', 'partial', 'Family medication history'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for medication adverse events'),
      createPermission('lab_results', 'full', 'Full lab results for monitoring'),
      createPermission('referral_history', 'full', 'Medication-related referrals'),
    ],
    post_op_follow_up: [
      createPermission('demographics', 'full', 'Required for patient identification'),
      createPermission('allergies', 'full', 'Required for postoperative medication safety'),
      createPermission('current_medications', 'full', 'Required for postoperative medication management'),
      createPermission('psychiatric_medications', 'full', 'Postoperative psychiatric medication management'),
      createPermission('vitals', 'full', 'Core postoperative monitoring'),
      createPermission('imaging', 'full', 'Postoperative imaging review'),
      createPermission('active_conditions', 'full', 'Required for postoperative care'),
      createPermission('surgical_history', 'full', 'Critical for postoperative continuity'),
      createPermission('mental_health_notes', 'partial', 'Mental health notes if relevant'),
      createPermission('social_history', 'partial', 'Social factors in recovery'),
      createPermission('family_history', 'denied', 'Family history not typically required'),
      createPermission('billing_insurance', 'denied', 'Billing handled by administrative staff'),
      createPermission('emergency_contact', 'full', 'Required for postoperative emergency contact'),
      createPermission('lab_results', 'full', 'Postoperative lab monitoring'),
      createPermission('referral_history', 'partial', 'Relevant referrals'),
    ],
  },
};

// Sensitive access combinations that require special logging
const sensitiveCombos: Record<ClinicalRole, ClinicalContext[]> = {
  er_doctor: [],
  triage_nurse: [],
  physiotherapist: [],
  psychiatrist: ['trauma_emergency', 'routine_checkup', 'pre_op_assessment', 'post_op_follow_up'],
  admin_staff: ['trauma_emergency', 'mental_health_crisis', 'pre_op_assessment', 'medication_review', 'post_op_follow_up'],
  surgeon: ['trauma_emergency', 'routine_checkup', 'mental_health_crisis', 'medication_review'],
  gp: [],
};

// Audit justification requirements
const requiresAuditJustification: Record<ClinicalRole, ClinicalContext[]> = {
  er_doctor: [],
  triage_nurse: [],
  physiotherapist: [],
  psychiatrist: ['trauma_emergency', 'pre_op_assessment'],
  admin_staff: ['trauma_emergency', 'routine_checkup', 'mental_health_crisis', 'pre_op_assessment', 'medication_review', 'post_op_follow_up'],
  surgeon: ['trauma_emergency', 'mental_health_crisis'],
  gp: [],
};

/**
 * Get the complete access policy for a role-context combination
 */
export function getAccessPolicy(role: ClinicalRole, context: ClinicalContext): AccessPolicy {
  const permissions = policies[role][context];
  const isSensitive = sensitiveCombos[role]?.includes(context) ?? false;
  const needsAudit = requiresAuditJustification[role]?.includes(context) ?? false;

  let sensitiveAccessMessage: string | undefined;
  if (isSensitive) {
    if (role === 'psychiatrist' && context !== 'mental_health_crisis' && context !== 'medication_review') {
      sensitiveAccessMessage = 'Psychiatrist access outside mental health context requires heightened justification';
    } else if (role === 'admin_staff') {
      sensitiveAccessMessage = 'Administrative access to clinical contexts requires documented justification';
    } else if (role === 'surgeon') {
      sensitiveAccessMessage = 'Surgical access to non-surgical contexts requires documented clinical justification';
    }
  }

  return {
    role,
    context,
    permissions,
    requiresAuditJustification: needsAudit,
    sensitiveAccessFlag: isSensitive,
    sensitiveAccessMessage,
  };
}

/**
 * Get permission for a specific field
 */
export function getFieldPermission(
  role: ClinicalRole,
  context: ClinicalContext,
  field: PatientDataField
): FieldPermission {
  const policy = getAccessPolicy(role, context);
  const permission = policy.permissions.find((p) => p.field === field);
  if (!permission) {
    return {
      field,
      level: 'denied',
      reason: 'Field not defined in policy - access denied by default',
    };
  }
  return permission;
}

/**
 * Check if a role-context combination is sensitive and requires special logging
 */
export function isSensitiveAccessCombo(role: ClinicalRole, context: ClinicalContext): boolean {
  return sensitiveCombos[role]?.includes(context) ?? false;
}

/**
 * Get human-readable label for a role
 */
export function getRoleLabel(role: ClinicalRole): string {
  const labels: Record<ClinicalRole, string> = {
    er_doctor: 'ER Doctor',
    triage_nurse: 'Triage Nurse',
    physiotherapist: 'Physiotherapist',
    psychiatrist: 'Psychiatrist',
    admin_staff: 'Admin Staff',
    surgeon: 'Surgeon',
    gp: 'General Practitioner',
  };
  return labels[role];
}

/**
 * Get human-readable label for a context
 */
export function getContextLabel(context: ClinicalContext): string {
  const labels: Record<ClinicalContext, string> = {
    trauma_emergency: 'Trauma Emergency',
    routine_checkup: 'Routine Checkup',
    mental_health_crisis: 'Mental Health Crisis',
    pre_op_assessment: 'Pre-Op Assessment',
    medication_review: 'Medication Review',
    post_op_follow_up: 'Post-Op Follow Up',
  };
  return labels[context];
}

/**
 * Get all available roles
 */
export function getAllRoles(): ClinicalRole[] {
  return ['er_doctor', 'triage_nurse', 'physiotherapist', 'psychiatrist', 'admin_staff', 'surgeon', 'gp'];
}

/**
 * Get all available contexts
 */
export function getAllContexts(): ClinicalContext[] {
  return ['trauma_emergency', 'routine_checkup', 'mental_health_crisis', 'pre_op_assessment', 'medication_review', 'post_op_follow_up'];
}

/**
 * Get a summary of access levels for a role-context combination
 */
export function getAccessSummary(role: ClinicalRole, context: ClinicalContext): {
  fullCount: number;
  partialCount: number;
  deniedCount: number;
  grantedFields: PatientDataField[];
  partialFields: PatientDataField[];
} {
  const policy = getAccessPolicy(role, context);
  const grantedFields: PatientDataField[] = [];
  const partialFields: PatientDataField[] = [];

  for (const perm of policy.permissions) {
    if (perm.level === 'full') {
      grantedFields.push(perm.field);
    } else if (perm.level === 'partial') {
      partialFields.push(perm.field);
    }
  }

  return {
    fullCount: grantedFields.length,
    partialCount: partialFields.length,
    deniedCount: policy.permissions.filter((p) => p.level === 'denied').length,
    grantedFields,
    partialFields,
  };
}
