/**
 * Patient Data Generator using Faker.js (FREE)
 * Generates realistic medical patient data for testing and development
 * 
 * SECURITY NOTE: This is for DEVELOPMENT/TESTING ONLY
 * Never use in production with real patient data
 */

import { faker } from '@faker-js/faker';
import type { PatientContext } from '@/types/medical';

// ============================================================================
// MEDICAL DATA TEMPLATES
// ============================================================================

const COMMON_CONDITIONS = [
  { name: 'Essential Hypertension', code: 'I10', severity: 'moderate', status: 'active' },
  { name: 'Type 2 Diabetes Mellitus', code: 'E11.9', severity: 'moderate', status: 'active' },
  { name: 'Hyperlipidemia', code: 'E78.5', severity: 'mild', status: 'active' },
  { name: 'Chronic Kidney Disease Stage 2', code: 'N18.2', severity: 'moderate', status: 'active' },
  { name: 'Atrial Fibrillation', code: 'I48.91', severity: 'moderate', status: 'active' },
  { name: 'Coronary Artery Disease', code: 'I25.10', severity: 'severe', status: 'active' },
  { name: 'Asthma', code: 'J45.909', severity: 'mild', status: 'managed' },
  { name: 'COPD', code: 'J44.9', severity: 'moderate', status: 'active' },
  { name: 'Osteoarthritis', code: 'M19.90', severity: 'mild', status: 'managed' },
  { name: 'Depression', code: 'F32.9', severity: 'moderate', status: 'active' },
];

const COMMON_MEDICATIONS = [
  { name: 'Lisinopril', status: 'active' },
  { name: 'Metformin', status: 'active' },
  { name: 'Atorvastatin', status: 'active' },
  { name: 'Aspirin', status: 'active' },
  { name: 'Warfarin', status: 'active' },
  { name: 'Metoprolol', status: 'active' },
  { name: 'Omeprazole', status: 'active' },
  { name: 'Levothyroxine', status: 'active' },
];

const COMMON_ALLERGIES = [
  { name: 'Penicillin', criticality: 'high' },
  { name: 'Sulfa drugs', criticality: 'high' },
  { name: 'Latex', criticality: 'moderate' },
  { name: 'Shellfish', criticality: 'high' },
  { name: 'Peanuts', criticality: 'high' },
  { name: 'Iodine contrast', criticality: 'moderate' },
];

// ============================================================================
// PATIENT GENERATION (Faker.js - FREE)
// ============================================================================

/**
 * Generate a single patient with realistic medical data
 */
export function generatePatient(): PatientContext {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const gender = faker.helpers.arrayElement(['male', 'female', 'other']);
  const birthDate = faker.date.birthdate({ min: 18, max: 95, mode: 'age' });
  const age = new Date().getFullYear() - birthDate.getFullYear();

  // Generate conditions (1-4 conditions)
  const numConditions = faker.number.int({ min: 1, max: 4 });
  const conditions = faker.helpers
    .arrayElements(COMMON_CONDITIONS, numConditions)
    .map((condition) => ({
      name: condition.name,
      status: condition.status,
      onset: faker.date.past({ years: 5 }).toISOString().split('T')[0],
    }));

  // Generate medications (2-6 medications)
  const numMedications = faker.number.int({ min: 2, max: 6 });
  const medications = faker.helpers
    .arrayElements(COMMON_MEDICATIONS, numMedications)
    .map((med) => ({
      name: med.name,
      status: med.status,
    }));

  // Generate allergies (0-3 allergies)
  const numAllergies = faker.number.int({ min: 0, max: 3 });
  const allergies = faker.helpers
    .arrayElements(COMMON_ALLERGIES, numAllergies)
    .map((allergy) => ({
      name: allergy.name,
      criticality: allergy.criticality,
    }));

  // Generate encounters (1-5 encounters)
  const numEncounters = faker.number.int({ min: 1, max: 5 });
  const encounterTypes = ['Emergency', 'Outpatient', 'Inpatient', 'Urgent Care', 'Telehealth'];
  const encounters = Array.from({ length: numEncounters }, () => ({
    type: faker.helpers.arrayElement(encounterTypes),
    date: faker.date.past({ years: 2 }).toISOString().split('T')[0],
    status: faker.helpers.arrayElement(['finished', 'in-progress', 'planned']),
  }));

  return {
    patient: {
      id: faker.string.uuid(),
      name: `${firstName} ${lastName}`,
      age,
      gender,
      birthDate: birthDate.toISOString().split('T')[0],
    },
    conditions,
    medications,
    allergies,
    encounters,
  };
}

/**
 * Generate multiple patients
 */
export function generatePatients(count: number = 10): PatientContext[] {
  return Array.from({ length: count }, () => generatePatient());
}

/**
 * Generate patient with specific characteristics
 */
export function generatePatientWithConditions(conditionNames: string[]): PatientContext {
  const patient = generatePatient();
  
  // Override conditions with specified ones
  patient.conditions = conditionNames.map(name => {
    const template = COMMON_CONDITIONS.find(c => c.name === name);
    return {
      name,
      status: template?.status || 'active',
      onset: faker.date.past({ years: 5 }).toISOString().split('T')[0],
    };
  });
  
  return patient;
}

/**
 * Generate elderly patient (65+)
 */
export function generateElderlyPatient(): PatientContext {
  const patient = generatePatient();
  const birthDate = faker.date.birthdate({ min: 65, max: 95, mode: 'age' });
  
  return {
    ...patient,
    patient: {
      ...patient.patient,
      age: new Date().getFullYear() - birthDate.getFullYear(),
      birthDate: birthDate.toISOString().split('T')[0],
    },
  };
}

/**
 * Generate pediatric patient (<18)
 */
export function generatePediatricPatient(): PatientContext {
  const patient = generatePatient();
  const birthDate = faker.date.birthdate({ min: 0, max: 17, mode: 'age' });
  
  return {
    ...patient,
    patient: {
      ...patient.patient,
      age: new Date().getFullYear() - birthDate.getFullYear(),
      birthDate: birthDate.toISOString().split('T')[0],
    },
    // Pediatric patients typically have fewer conditions
    conditions: patient.conditions.slice(0, 2),
  };
}

// ============================================================================
// EXPORT UTILITIES
// ============================================================================

/**
 * Export patients to JSON file
 */
export function exportPatientsToJSON(patients: PatientContext[]): string {
  return JSON.stringify(patients, null, 2);
}

/**
 * Export patients to CSV
 */
export function exportPatientsToCSV(patients: PatientContext[]): string {
  const headers = [
    'ID',
    'Name',
    'Age',
    'Gender',
    'Birth Date',
    'Conditions',
    'Medications',
    'Allergies',
  ];

  const rows = patients.map(p => [
    p.patient.id,
    p.patient.name,
    p.patient.age,
    p.patient.gender,
    p.patient.birthDate,
    p.conditions.map(c => c.name).join('; '),
    p.medications.map(m => m.name).join('; '),
    p.allergies.map(a => a.name).join('; '),
  ]);

  return [headers, ...rows].map(row => row.join(',')).join('\n');
}

/**
 * Download patients as JSON file
 */
export function downloadPatientsJSON(patients: PatientContext[], filename: string = 'patients.json') {
  const json = exportPatientsToJSON(patients);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Download patients as CSV file
 */
export function downloadPatientsCSV(patients: PatientContext[], filename: string = 'patients.csv') {
  const csv = exportPatientsToCSV(patients);
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ============================================================================
// USAGE EXAMPLES
// ============================================================================

/**
 * Example: Generate 10 patients
 * 
 * ```typescript
 * const patients = generatePatients(10);
 * console.log(patients);
 * ```
 */

/**
 * Example: Generate patient with specific conditions
 * 
 * ```typescript
 * const diabeticPatient = generatePatientWithConditions([
 *   'Type 2 Diabetes Mellitus',
 *   'Essential Hypertension'
 * ]);
 * ```
 */

/**
 * Example: Generate elderly patient
 * 
 * ```typescript
 * const elderlyPatient = generateElderlyPatient();
 * console.log(elderlyPatient.patient.age); // 65-95
 * ```
 */

/**
 * Example: Export to JSON and download
 * 
 * ```typescript
 * const patients = generatePatients(10);
 * downloadPatientsJSON(patients, 'test-patients.json');
 * ```
 */

export default {
  generatePatient,
  generatePatients,
  generatePatientWithConditions,
  generateElderlyPatient,
  generatePediatricPatient,
  exportPatientsToJSON,
  exportPatientsToCSV,
  downloadPatientsJSON,
  downloadPatientsCSV,
};
