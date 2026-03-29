// TypeScript interfaces for FHIR resources and app state

export interface PatientResource {
  resourceType: 'Patient';
  id: string;
  name?: Array<{
    use?: string;
    family?: string;
    given?: string[];
    text?: string;
  }>;
  gender?: string;
  birthDate?: string;
}

export interface ConditionResource {
  resourceType: 'Condition';
  id: string;
  clinicalStatus?: {
    coding?: Array<{ code?: string; display?: string }>;
  };
  code?: {
    coding?: Array<{ system?: string; code?: string; display?: string }>;
    text?: string;
  };
  onsetDateTime?: string;
}

export interface MedicationResource {
  resourceType: 'MedicationRequest' | 'MedicationStatement';
  id: string;
  status?: string;
  medicationCodeableConcept?: {
    coding?: Array<{ system?: string; code?: string; display?: string }>;
    text?: string;
  };
  medicationReference?: {
    display?: string;
  };
}

export interface AllergyResource {
  resourceType: 'AllergyIntolerance';
  id: string;
  clinicalStatus?: {
    coding?: Array<{ code?: string }>;
  };
  code?: {
    coding?: Array<{ display?: string }>;
    text?: string;
  };
  criticality?: string;
}

export interface EncounterResource {
  resourceType: 'Encounter';
  id: string;
  status?: string;
  class?: {
    code?: string;
    display?: string;
  };
  type?: Array<{
    coding?: Array<{ display?: string }>;
    text?: string;
  }>;
  period?: {
    start?: string;
    end?: string;
  };
}

export interface PatientContext {
  patient: {
    id: string;
    name: string;
    age: number;
    gender: string;
    birthDate: string;
  };
  conditions: Array<{ name: string; status: string; onset?: string }>;
  medications: Array<{ name: string; status: string }>;
  allergies: Array<{ name: string; criticality: string }>;
  encounters: Array<{ type: string; date: string; status: string }>;
}

export interface DrugInteraction {
  drug: string;
  interactsWith: string;
  severity: 'dangerous' | 'caution' | 'safe';
  description: string;
}

export interface SOAPNote {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
}

export interface ActionOutputs {
  dischargeSummary: string;
  referralLetter: string;
  priorAuth: string;
}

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

export type AgentStatus = 'idle' | 'thinking' | 'complete' | 'error';
