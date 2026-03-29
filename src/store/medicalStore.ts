import { create } from 'zustand';
import type { AgentStatus, HypothesisOutput, Diagnosis } from '@/types/medical';

export interface AttachedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  data?: string; // base64 for images
}

export interface FileAnalysis {
  fileId: string;
  analysis: string;
}

export interface SessionMedication {
  name: string;
  dose: string;
  source: 'fhir' | 'session' | 'suggested';
}

interface HypothesisEngineState {
  symptoms: string[];
  attachedFiles: AttachedFile[];
  fileAnalyses: FileAnalysis[];
  includePatientRecord: boolean;
  includeScribeNotes: boolean;
  output: HypothesisOutput | null;
  status: AgentStatus;
}

interface SafetyGuardianState {
  sessionMedications: SessionMedication[];
  checkedMedications: string[];
}

interface MedicalStore {
  // Hypothesis Engine
  hypothesisEngine: HypothesisEngineState;
  addSymptom: (symptom: string) => void;
  removeSymptom: (symptom: string) => void;
  attachFile: (file: AttachedFile) => void;
  removeFile: (fileId: string) => void;
  addFileAnalysis: (analysis: FileAnalysis) => void;
  setIncludePatientRecord: (include: boolean) => void;
  setIncludeScribeNotes: (include: boolean) => void;
  setHypothesisOutput: (output: HypothesisOutput | null) => void;
  setHypothesisStatus: (status: AgentStatus) => void;
  clearHypothesis: () => void;

  // Safety Guardian
  safetyGuardian: SafetyGuardianState;
  toggleMedication: (medicationName: string) => void;
  addSessionMedication: (medication: SessionMedication) => void;
  removeSessionMedication: (medicationName: string) => void;
  initializeMedications: (medications: string[]) => void;
}

const initialHypothesisEngine: HypothesisEngineState = {
  symptoms: [],
  attachedFiles: [],
  fileAnalyses: [],
  includePatientRecord: true,
  includeScribeNotes: true,
  output: null,
  status: 'idle',
};

const initialSafetyGuardian: SafetyGuardianState = {
  sessionMedications: [],
  checkedMedications: [],
};

export const useMedicalStore = create<MedicalStore>((set, get) => ({
  // Hypothesis Engine
  hypothesisEngine: initialHypothesisEngine,

  addSymptom: (symptom: string) =>
    set((state) => ({
      hypothesisEngine: {
        ...state.hypothesisEngine,
        symptoms: [...state.hypothesisEngine.symptoms, symptom],
      },
    })),

  removeSymptom: (symptom: string) =>
    set((state) => ({
      hypothesisEngine: {
        ...state.hypothesisEngine,
        symptoms: state.hypothesisEngine.symptoms.filter((s) => s !== symptom),
      },
    })),

  attachFile: (file: AttachedFile) =>
    set((state) => ({
      hypothesisEngine: {
        ...state.hypothesisEngine,
        attachedFiles: [...state.hypothesisEngine.attachedFiles, file],
      },
    })),

  removeFile: (fileId: string) =>
    set((state) => ({
      hypothesisEngine: {
        ...state.hypothesisEngine,
        attachedFiles: state.hypothesisEngine.attachedFiles.filter((f) => f.id !== fileId),
        fileAnalyses: state.hypothesisEngine.fileAnalyses.filter((a) => a.fileId !== fileId),
      },
    })),

  addFileAnalysis: (analysis: FileAnalysis) =>
    set((state) => ({
      hypothesisEngine: {
        ...state.hypothesisEngine,
        fileAnalyses: [...state.hypothesisEngine.fileAnalyses, analysis],
      },
    })),

  setIncludePatientRecord: (include: boolean) =>
    set((state) => ({
      hypothesisEngine: {
        ...state.hypothesisEngine,
        includePatientRecord: include,
      },
    })),

  setIncludeScribeNotes: (include: boolean) =>
    set((state) => ({
      hypothesisEngine: {
        ...state.hypothesisEngine,
        includeScribeNotes: include,
      },
    })),

  setHypothesisOutput: (output: HypothesisOutput | null) =>
    set((state) => ({
      hypothesisEngine: {
        ...state.hypothesisEngine,
        output,
      },
    })),

  setHypothesisStatus: (status: AgentStatus) =>
    set((state) => ({
      hypothesisEngine: {
        ...state.hypothesisEngine,
        status,
      },
    })),

  clearHypothesis: () =>
    set(() => ({
      hypothesisEngine: initialHypothesisEngine,
    })),

  // Safety Guardian
  safetyGuardian: initialSafetyGuardian,

  toggleMedication: (medicationName: string) =>
    set((state) => {
      const isChecked = state.safetyGuardian.checkedMedications.includes(medicationName);
      return {
        safetyGuardian: {
          ...state.safetyGuardian,
          checkedMedications: isChecked
            ? state.safetyGuardian.checkedMedications.filter((m) => m !== medicationName)
            : [...state.safetyGuardian.checkedMedications, medicationName],
        },
      };
    }),

  addSessionMedication: (medication: SessionMedication) =>
    set((state) => ({
      safetyGuardian: {
        ...state.safetyGuardian,
        sessionMedications: [...state.safetyGuardian.sessionMedications, medication],
        checkedMedications: [...state.safetyGuardian.checkedMedications, medication.name],
      },
    })),

  removeSessionMedication: (medicationName: string) =>
    set((state) => ({
      safetyGuardian: {
        ...state.safetyGuardian,
        sessionMedications: state.safetyGuardian.sessionMedications.filter(
          (m) => m.name !== medicationName
        ),
        checkedMedications: state.safetyGuardian.checkedMedications.filter(
          (m) => m !== medicationName
        ),
      },
    })),

  initializeMedications: (medications: string[]) =>
    set(() => ({
      safetyGuardian: {
        sessionMedications: medications.map((m) => ({ name: m, dose: '', source: 'fhir' as const })),
        checkedMedications: medications,
      },
    })),
}));
