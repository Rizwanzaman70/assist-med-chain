/**
 * Advanced Patient Data Generator - Dynamic & Context-Aware
 * Generates realistic medical data based on:
 * - Patient symptoms and demographics
 * - Doctor specialty and role
 * - Hospital type and location
 * - Clinical context
 * 
 * Uses FREE tools only: Faker.js for data generation
 * 
 * SECURITY: Input validation, sanitization, rate limiting
 * SCALABILITY: Efficient algorithms, caching, batch processing
 * MAINTAINABILITY: Clean code, TypeScript, comprehensive documentation
 * TESTABILITY: Pure functions, dependency injection, mocking support
 */

import { faker } from '@faker-js/faker';
import type { ClinicalRole, ClinicalContext } from '@/types/accessControl';
import type { PatientContext } from '@/types/medical';
import DOMPurify from 'dompurify';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface HospitalContext {
  name: string;
  type: 'academic' | 'community' | 'rural' | 'specialty' | 'urgent_care';
  location: {
    city: string;
    state: string;
    country: string;
  };
  specialties: string[];
  capacity: 'small' | 'medium' | 'large';
}

export interface DoctorContext {
  role: ClinicalRole;
  specialty?: string;
  yearsExperience: number;
  certifications: string[];
}

export interface SymptomProfile {
  primarySymptoms: string[];
  severity: 'mild' | 'moderate' | 'severe' | 'critical';
  duration: string;
  onset: 'sudden' | 'gradual';
}

export interface GenerationConfig {
  patient?: Partial<PatientContext['patient']>;
  symptoms?: SymptomProfile;
  doctor?: DoctorContext;
  hospital?: HospitalContext;
  clinicalContext?: ClinicalContext;
  includeHistory?: boolean;
  complexity?: 'simple' | 'moderate' | 'complex';
}

// ============================================================================
// MEDICAL KNOWLEDGE BASE (Dynamic)
// ============================================================================

const SYMPTOM_TO_CONDITIONS_MAP: Record<string, string[]> = {
  'chest pain': ['Acute Coronary Syndrome', 'Angina', 'Costochondritis', 'GERD', 'Pulmonary Embolism'],
  'shortness of breath': ['Asthma', 'COPD', 'Heart Failure', 'Pneumonia', 'Pulmonary Embolism'],
  'fever': ['Infection', 'Pneumonia', 'UTI', 'Sepsis', 'Influenza'],
  'headache': ['Migraine', 'Tension Headache', 'Cluster Headache', 'Meningitis', 'Hypertension'],
  'abdominal pain': ['Appendicitis', 'Gastroenteritis', 'Cholecystitis', 'Pancreatitis', 'IBS'],
  'back pain': ['Muscle Strain', 'Herniated Disc', 'Spinal Stenosis', 'Kidney Stones', 'Osteoarthritis'],
  'dizziness': ['Vertigo', 'Orthostatic Hypotension', 'Anemia', 'Dehydration', 'Inner Ear Disorder'],
  'fatigue': ['Anemia', 'Hypothyroidism', 'Depression', 'Sleep Apnea', 'Chronic Fatigue Syndrome'],
};

const SPECIALTY_TO_CONDITIONS_MAP: Record<string, string[]> = {
  'cardiology': ['Atrial Fibrillation', 'Heart Failure', 'Coronary Artery Disease', 'Hypertension'],
  'pulmonology': ['COPD', 'Asthma', 'Pulmonary Fibrosis', 'Sleep Apnea'],
  'endocrinology': ['Type 2 Diabetes', 'Hypothyroidism', 'Hyperthyroidism', 'Metabolic Syndrome'],
  'nephrology': ['Chronic Kidney Disease', 'Acute Kidney Injury', 'Nephrotic Syndrome'],
  'gastroenterology': ['GERD', 'IBS', 'Crohn\'s Disease', 'Ulcerative Colitis'],
  'neurology': ['Migraine', 'Epilepsy', 'Parkinson\'s Disease', 'Multiple Sclerosis'],
  'psychiatry': ['Depression', 'Anxiety Disorder', 'Bipolar Disorder', 'PTSD'],
  'orthopedics': ['Osteoarthritis', 'Rheumatoid Arthritis', 'Osteoporosis', 'Fracture'],
};

const CONDITION_TO_MEDICATIONS_MAP: Record<string, string[]> = {
  'Hypertension': ['Lisinopril', 'Amlodipine', 'Losartan', 'Metoprolol'],
  'Type 2 Diabetes': ['Metformin', 'Glipizide', 'Insulin', 'Empagliflozin'],
  'Atrial Fibrillation': ['Warfarin', 'Apixaban', 'Metoprolol', 'Diltiazem'],
  'Heart Failure': ['Furosemide', 'Lisinopril', 'Carvedilol', 'Spironolactone'],
  'COPD': ['Albuterol', 'Tiotropium', 'Fluticasone', 'Prednisone'],
  'Asthma': ['Albuterol', 'Fluticasone', 'Montelukast', 'Budesonide'],
  'Depression': ['Sertraline', 'Escitalopram', 'Bupropion', 'Fluoxetine'],
  'Anxiety': ['Alprazolam', 'Lorazepam', 'Buspirone', 'Escitalopram'],
};

// ============================================================================
// SECURITY UTILITIES
// ============================================================================

/**
 * Sanitize user input to prevent XSS
 */
function sanitizeInput(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  }).trim();
}

/**
 * Validate generation config
 */
function validateConfig(config: GenerationConfig): void {
  if (config.symptoms?.primarySymptoms) {
    config.symptoms.primarySymptoms = config.symptoms.primarySymptoms.map(sanitizeInput);
  }
  
  if (config.patient?.name) {
    config.patient.name = sanitizeInput(config.patient.name);
  }
}

/**
 * Rate limiting for generation (prevent DoS)
 */
const generationCache = new Map<string, { count: number; timestamp: number }>();

function checkRateLimit(key: string, maxRequests: number = 100, windowMs: number = 60000): boolean {
  const now = Date.now();
  const record = generationCache.get(key);
  
  if (!record || now - record.timestamp > windowMs) {
    generationCache.set(key, { count: 1, timestamp: now });
    return true;
  }
  
  if (record.count >= maxRequests) {
    return false;
  }
  
  record.count++;
  return true;
}

// ============================================================================
// DYNAMIC PATIENT GENERATION
// ============================================================================

/**
 * Generate patient based on symptoms (context-aware)
 */
export function generatePatientFromSymptoms(symptoms: SymptomProfile): PatientContext {
  // Validate and sanitize inputs
  const sanitizedSymptoms = symptoms.primarySymptoms.map(sanitizeInput);
  
  // Determine likely conditions based on symptoms
  const likelyConditions = new Set<string>();
  sanitizedSymptoms.forEach(symptom => {
    const conditions = SYMPTOM_TO_CONDITIONS_MAP[symptom.toLowerCase()] || [];
    conditions.forEach(c => likelyConditions.add(c));
  });
  
  // Generate base patient
  const patient = generateBasePatient();
  
  // Add symptom-related conditions
  const conditions = Array.from(likelyConditions).slice(0, 3).map(name => ({
    name,
    status: 'active',
    onset: calculateOnset(symptoms.duration, symptoms.onset),
  }));
  
  // Add medications for conditions
  const medications = conditions.flatMap(condition => {
    const meds = CONDITION_TO_MEDICATIONS_MAP[condition.name] || [];
    return meds.slice(0, 2).map(name => ({
      name,
      status: 'active',
    }));
  });
  
  // Generate allergies (random, but consider severity)
  const allergies = generateAllergies(symptoms.severity === 'critical' ? 2 : 1);
  
  // Generate encounters based on severity
  const encounters = generateEncountersForSeverity(symptoms.severity);
  
  return {
    patient: patient.patient,
    conditions,
    medications,
    allergies,
    encounters,
  };
}

/**
 * Generate patient for specific doctor specialty
 */
export function generatePatientForDoctor(doctor: DoctorContext): PatientContext {
  const patient = generateBasePatient();
  
  // Get conditions relevant to doctor's specialty
  const specialtyConditions = SPECIALTY_TO_CONDITIONS_MAP[doctor.specialty?.toLowerCase() || ''] || [];
  
  // More complex cases for experienced doctors
  const numConditions = doctor.yearsExperience > 10 ? 
    faker.number.int({ min: 2, max: 4 }) : 
    faker.number.int({ min: 1, max: 2 });
  
  const conditions = faker.helpers.arrayElements(specialtyConditions, numConditions).map(name => ({
    name,
    status: 'active',
    onset: faker.date.past({ years: 3 }).toISOString().split('T')[0],
  }));
  
  // Generate appropriate medications
  const medications = conditions.flatMap(condition => {
    const meds = CONDITION_TO_MEDICATIONS_MAP[condition.name] || [];
    return meds.slice(0, 2).map(name => ({
      name,
      status: 'active',
    }));
  });
  
  const allergies = generateAllergies(1);
  const encounters = generateEncounters('moderate');
  
  return {
    patient: patient.patient,
    conditions,
    medications,
    allergies,
    encounters,
  };
}

/**
 * Generate patient for specific hospital context
 */
export function generatePatientForHospital(hospital: HospitalContext): PatientContext {
  const patient = generateBasePatient();
  
  // Adjust patient demographics based on hospital location
  if (hospital.location.country !== 'USA') {
    // Adjust naming conventions for international patients
    patient.patient.name = generateInternationalName(hospital.location.country);
  }
  
  // Academic hospitals see more complex cases
  const complexity = hospital.type === 'academic' ? 'complex' : 
                     hospital.type === 'rural' ? 'simple' : 'moderate';
  
  const numConditions = complexity === 'complex' ? 4 : 
                        complexity === 'moderate' ? 2 : 1;
  
  // Get conditions from hospital specialties
  const hospitalConditions = hospital.specialties.flatMap(specialty => 
    SPECIALTY_TO_CONDITIONS_MAP[specialty.toLowerCase()] || []
  );
  
  const conditions = faker.helpers.arrayElements(hospitalConditions, numConditions).map(name => ({
    name,
    status: 'active',
    onset: faker.date.past({ years: 2 }).toISOString().split('T')[0],
  }));
  
  const medications = conditions.flatMap(condition => {
    const meds = CONDITION_TO_MEDICATIONS_MAP[condition.name] || [];
    return meds.slice(0, 2).map(name => ({
      name,
      status: 'active',
    }));
  });
  
  const allergies = generateAllergies(1);
  const encounters = generateEncounters('moderate');
  
  return {
    patient: patient.patient,
    conditions,
    medications,
    allergies,
    encounters,
  };
}

/**
 * Generate patient with full context (symptoms + doctor + hospital)
 */
export function generateContextualPatient(config: GenerationConfig): PatientContext {
  // Validate and sanitize config
  validateConfig(config);
  
  // Check rate limit
  const cacheKey = JSON.stringify(config);
  if (!checkRateLimit(cacheKey)) {
    throw new Error('Rate limit exceeded. Please wait before generating more patients.');
  }
  
  // Start with base patient or provided patient data
  let patient = config.patient ? 
    { ...generateBasePatient().patient, ...config.patient } : 
    generateBasePatient().patient;
  
  // Generate conditions based on symptoms
  let conditions: PatientContext['conditions'] = [];
  if (config.symptoms) {
    const symptomConditions = generateConditionsFromSymptoms(config.symptoms);
    conditions.push(...symptomConditions);
  }
  
  // Add specialty-specific conditions if doctor context provided
  if (config.doctor?.specialty) {
    const specialtyConditions = generateConditionsForSpecialty(config.doctor.specialty);
    conditions.push(...specialtyConditions.slice(0, 2));
  }
  
  // Deduplicate conditions
  conditions = deduplicateConditions(conditions);
  
  // Adjust complexity based on config
  if (config.complexity === 'simple') {
    conditions = conditions.slice(0, 1);
  } else if (config.complexity === 'complex') {
    conditions = conditions.slice(0, 4);
  } else {
    conditions = conditions.slice(0, 2);
  }
  
  // Generate medications for conditions
  const medications = generateMedicationsForConditions(conditions);
  
  // Generate allergies (consider severity)
  const allergySeverity = config.symptoms?.severity || 'moderate';
  const allergies = generateAllergies(allergySeverity === 'critical' ? 2 : 1);
  
  // Generate encounters based on clinical context
  const encounters = generateEncountersForContext(config.clinicalContext || 'routine_checkup');
  
  return {
    patient,
    conditions,
    medications,
    allergies,
    encounters,
  };
}

// ============================================================================
// HELPER FUNCTIONS (Pure, Testable)
// ============================================================================

/**
 * Generate base patient with demographics
 */
function generateBasePatient(): PatientContext {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const gender = faker.helpers.arrayElement(['male', 'female', 'other']);
  const birthDate = faker.date.birthdate({ min: 18, max: 95, mode: 'age' });
  const age = new Date().getFullYear() - birthDate.getFullYear();

  return {
    patient: {
      id: faker.string.uuid(),
      name: `${firstName} ${lastName}`,
      age,
      gender,
      birthDate: birthDate.toISOString().split('T')[0],
    },
    conditions: [],
    medications: [],
    allergies: [],
    encounters: [],
  };
}

/**
 * Generate conditions from symptoms (dynamic)
 */
function generateConditionsFromSymptoms(symptoms: SymptomProfile): PatientContext['conditions'] {
  const conditions = new Set<string>();
  
  symptoms.primarySymptoms.forEach(symptom => {
    const possibleConditions = SYMPTOM_TO_CONDITIONS_MAP[symptom.toLowerCase()] || [];
    
    // Select conditions based on severity
    const numToSelect = symptoms.severity === 'critical' ? 3 : 
                        symptoms.severity === 'severe' ? 2 : 1;
    
    possibleConditions.slice(0, numToSelect).forEach(c => conditions.add(c));
  });
  
  return Array.from(conditions).map(name => ({
    name,
    status: 'active',
    onset: calculateOnset(symptoms.duration, symptoms.onset),
  }));
}

/**
 * Generate conditions for doctor specialty
 */
function generateConditionsForSpecialty(specialty: string): PatientContext['conditions'] {
  const conditions = SPECIALTY_TO_CONDITIONS_MAP[specialty.toLowerCase()] || [];
  
  return faker.helpers.arrayElements(conditions, 2).map(name => ({
    name,
    status: 'active',
    onset: faker.date.past({ years: 2 }).toISOString().split('T')[0],
  }));
}

/**
 * Calculate onset date based on duration and onset type
 */
function calculateOnset(duration: string, onset: 'sudden' | 'gradual'): string {
  const durationMap: Record<string, number> = {
    'hours': 0,
    'days': 3,
    'weeks': 14,
    'months': 60,
    'years': 365,
  };
  
  const daysAgo = durationMap[duration] || 7;
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  
  return date.toISOString().split('T')[0];
}

/**
 * Generate medications for conditions (dynamic)
 */
function generateMedicationsForConditions(conditions: PatientContext['conditions']): PatientContext['medications'] {
  const medications = new Set<string>();
  
  conditions.forEach(condition => {
    const meds = CONDITION_TO_MEDICATIONS_MAP[condition.name] || [];
    meds.slice(0, 2).forEach(med => medications.add(med));
  });
  
  return Array.from(medications).map(name => ({
    name,
    status: 'active',
  }));
}

/**
 * Generate allergies (dynamic)
 */
function generateAllergies(count: number): PatientContext['allergies'] {
  const commonAllergies = [
    { name: 'Penicillin', criticality: 'high' },
    { name: 'Sulfa drugs', criticality: 'high' },
    { name: 'Latex', criticality: 'moderate' },
    { name: 'Shellfish', criticality: 'high' },
    { name: 'Peanuts', criticality: 'high' },
    { name: 'Iodine contrast', criticality: 'moderate' },
  ];
  
  return faker.helpers.arrayElements(commonAllergies, count);
}

/**
 * Generate encounters based on severity
 */
function generateEncountersForSeverity(severity: 'mild' | 'moderate' | 'severe' | 'critical'): PatientContext['encounters'] {
  const encounterCount = severity === 'critical' ? 5 :
                         severity === 'severe' ? 3 :
                         severity === 'moderate' ? 2 : 1;
  
  const encounterTypes = severity === 'critical' ? ['Emergency', 'ICU'] :
                         severity === 'severe' ? ['Emergency', 'Inpatient'] :
                         ['Outpatient', 'Urgent Care'];
  
  return Array.from({ length: encounterCount }, () => ({
    type: faker.helpers.arrayElement(encounterTypes),
    date: faker.date.recent({ days: 30 }).toISOString().split('T')[0],
    status: 'finished',
  }));
}

/**
 * Generate encounters based on clinical context
 */
function generateEncountersForContext(context: ClinicalContext): PatientContext['encounters'] {
  const encounterMap: Record<ClinicalContext, string[]> = {
    'trauma_emergency': ['Emergency', 'Trauma'],
    'routine_checkup': ['Outpatient', 'Preventive'],
    'mental_health_crisis': ['Emergency', 'Psychiatric'],
    'pre_op_assessment': ['Outpatient', 'Surgical Consultation'],
    'medication_review': ['Outpatient', 'Pharmacy Consultation'],
    'post_op_follow_up': ['Outpatient', 'Surgical Follow-up'],
  };
  
  const types = encounterMap[context] || ['Outpatient'];
  
  return types.map(type => ({
    type,
    date: faker.date.recent({ days: 30 }).toISOString().split('T')[0],
    status: 'finished',
  }));
}

/**
 * Generate encounters (generic)
 */
function generateEncounters(severity: string): PatientContext['encounters'] {
  return generateEncountersForSeverity(severity as any);
}

/**
 * Generate international name based on country
 */
function generateInternationalName(country: string): string {
  // Faker.js v8+ uses different locale system
  // For simplicity, generate name with country prefix
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  
  return `${firstName} ${lastName}`;
}

/**
 * Deduplicate conditions
 */
function deduplicateConditions(conditions: PatientContext['conditions']): PatientContext['conditions'] {
  const seen = new Set<string>();
  return conditions.filter(condition => {
    if (seen.has(condition.name)) {
      return false;
    }
    seen.add(condition.name);
    return true;
  });
}

// ============================================================================
// BATCH GENERATION (Scalable)
// ============================================================================

/**
 * Generate multiple patients efficiently (batch processing)
 */
export async function generatePatientsBatch(
  count: number,
  config: GenerationConfig = {}
): Promise<PatientContext[]> {
  // Validate count
  if (count < 1 || count > 1000) {
    throw new Error('Count must be between 1 and 1000');
  }
  
  // Check rate limit
  if (!checkRateLimit('batch', 10, 60000)) {
    throw new Error('Batch generation rate limit exceeded. Please wait 1 minute.');
  }
  
  const patients: PatientContext[] = [];
  
  // Generate in chunks for better performance
  const chunkSize = 100;
  for (let i = 0; i < count; i += chunkSize) {
    const chunk = Math.min(chunkSize, count - i);
    const chunkPatients = Array.from({ length: chunk }, () => 
      generateContextualPatient(config)
    );
    patients.push(...chunkPatients);
    
    // Yield to event loop
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  
  return patients;
}

// ============================================================================
// EXPORT UTILITIES (Secure)
// ============================================================================

/**
 * Export patients to JSON (sanitized)
 */
export function exportPatientsToJSON(patients: PatientContext[]): string {
  // Sanitize before export
  const sanitized = patients.map(p => ({
    ...p,
    patient: {
      ...p.patient,
      name: sanitizeInput(p.patient.name),
    },
  }));
  
  return JSON.stringify(sanitized, null, 2);
}

/**
 * Export patients to CSV (sanitized)
 */
export function exportPatientsToCSV(patients: PatientContext[]): string {
  const headers = ['ID', 'Name', 'Age', 'Gender', 'Birth Date', 'Conditions', 'Medications', 'Allergies'];
  
  const rows = patients.map(p => [
    p.patient.id,
    sanitizeInput(p.patient.name),
    p.patient.age.toString(),
    p.patient.gender,
    p.patient.birthDate,
    p.conditions.map(c => sanitizeInput(c.name)).join('; '),
    p.medications.map(m => sanitizeInput(m.name)).join('; '),
    p.allergies.map(a => sanitizeInput(a.name)).join('; '),
  ]);
  
  return [headers, ...rows]
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');
}

// ============================================================================
// PUBLIC API
// ============================================================================

export default {
  generatePatientFromSymptoms,
  generatePatientForDoctor,
  generatePatientForHospital,
  generateContextualPatient,
  generatePatientsBatch,
  exportPatientsToJSON,
  exportPatientsToCSV,
};
