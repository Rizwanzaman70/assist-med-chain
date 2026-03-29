// FHIR API utility — queries HAPI FHIR public sandbox
// MCP Integration Point: Replace with MCP server calls for production FHIR access

import type { PatientContext, PatientResource, ConditionResource, MedicationResource, AllergyResource, EncounterResource } from '@/types/medical';

const FHIR_BASE = 'https://hapi.fhir.org/baseR4';

function calculateAge(birthDate: string): number {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function getPatientName(patient: PatientResource): string {
  const name = patient.name?.[0];
  if (name?.text) return name.text;
  if (name?.given && name?.family) return `${name.given.join(' ')} ${name.family}`;
  return `Patient ${patient.id}`;
}

async function fetchFHIR<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${FHIR_BASE}/${path}`, {
      headers: { Accept: 'application/fhir+json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchPatientContext(patientId: string): Promise<PatientContext> {
  // Attempt real FHIR fetch
  const patient = await fetchFHIR<PatientResource>(`Patient/${patientId}`);
  
  if (!patient || patient.resourceType !== 'Patient') {
    console.warn('FHIR fetch failed, using mock data');
    return getMockPatientContext();
  }

  // Fetch related resources in parallel
  const [conditionsBundle, medsBundle, allergiesBundle, encountersBundle] = await Promise.all([
    fetchFHIR<any>(`Condition?patient=${patientId}&_count=20`),
    fetchFHIR<any>(`MedicationRequest?patient=${patientId}&_count=20`),
    fetchFHIR<any>(`AllergyIntolerance?patient=${patientId}&_count=20`),
    fetchFHIR<any>(`Encounter?patient=${patientId}&_count=3&_sort=-date`),
  ]);

  const conditions = (conditionsBundle?.entry || [])
    .map((e: any) => e.resource as ConditionResource)
    .filter((c: ConditionResource) => c.resourceType === 'Condition')
    .map((c: ConditionResource) => ({
      name: c.code?.text || c.code?.coding?.[0]?.display || 'Unknown',
      status: c.clinicalStatus?.coding?.[0]?.code || 'unknown',
      onset: c.onsetDateTime,
    }));

  const medications = (medsBundle?.entry || [])
    .map((e: any) => e.resource as MedicationResource)
    .filter((m: MedicationResource) => m.resourceType === 'MedicationRequest')
    .map((m: MedicationResource) => ({
      name: m.medicationCodeableConcept?.text || m.medicationCodeableConcept?.coding?.[0]?.display || m.medicationReference?.display || 'Unknown',
      status: m.status || 'unknown',
    }));

  const allergies = (allergiesBundle?.entry || [])
    .map((e: any) => e.resource as AllergyResource)
    .filter((a: AllergyResource) => a.resourceType === 'AllergyIntolerance')
    .map((a: AllergyResource) => ({
      name: a.code?.text || a.code?.coding?.[0]?.display || 'Unknown',
      criticality: a.criticality || 'unknown',
    }));

  const encounters = (encountersBundle?.entry || [])
    .map((e: any) => e.resource as EncounterResource)
    .filter((enc: EncounterResource) => enc.resourceType === 'Encounter')
    .slice(0, 3)
    .map((enc: EncounterResource) => ({
      type: enc.type?.[0]?.text || enc.type?.[0]?.coding?.[0]?.display || enc.class?.display || 'Encounter',
      date: enc.period?.start || 'Unknown',
      status: enc.status || 'unknown',
    }));

  // If we got very sparse data, augment with mock data for demo
  const ctx: PatientContext = {
    patient: {
      id: patient.id,
      name: getPatientName(patient),
      age: patient.birthDate ? calculateAge(patient.birthDate) : 67,
      gender: patient.gender || 'unknown',
      birthDate: patient.birthDate || '1957-03-15',
    },
    conditions: conditions.length > 0 ? conditions : getMockPatientContext().conditions,
    medications: medications.length > 0 ? medications : getMockPatientContext().medications,
    allergies: allergies.length > 0 ? allergies : getMockPatientContext().allergies,
    encounters: encounters.length > 0 ? encounters : getMockPatientContext().encounters,
  };

  return ctx;
}

export function getMockPatientContext(): PatientContext {
  return {
    patient: {
      id: 'smart-1288992',
      name: 'Daniel Adams',
      age: 67,
      gender: 'male',
      birthDate: '1957-03-15',
    },
    conditions: [
      { name: 'Essential Hypertension', status: 'active', onset: '2015-06-12' },
      { name: 'Type 2 Diabetes Mellitus', status: 'active', onset: '2018-01-20' },
      { name: 'Atrial Fibrillation', status: 'active', onset: '2024-11-05' },
      { name: 'Chronic Kidney Disease Stage 2', status: 'active', onset: '2020-08-14' },
    ],
    medications: [
      { name: 'Lisinopril 20mg', status: 'active' },
      { name: 'Metformin 500mg', status: 'active' },
      { name: 'Aspirin 81mg', status: 'active' },
      { name: 'Atorvastatin 40mg', status: 'active' },
    ],
    allergies: [
      { name: 'Penicillin', criticality: 'high' },
      { name: 'Sulfonamides', criticality: 'low' },
    ],
    encounters: [
      { type: 'Follow-up Visit', date: '2025-01-10', status: 'finished' },
      { type: 'Lab Work Review', date: '2024-12-15', status: 'finished' },
      { type: 'Annual Physical', date: '2024-09-22', status: 'finished' },
    ],
  };
}
