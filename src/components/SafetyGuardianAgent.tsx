// Safety Guardian Agent - Modified for Zero Trust Access Control
// Drug interaction checking with filtered data access

import { useState, useCallback, useEffect } from 'react';
import { AgentCard } from './AgentCard';
import { AccessDeniedMessage, PartialAccessMessage } from './ZeroTrustGate';
import { AccessLevelDot } from './AccessIndicator';
import type { AgentStatus, DrugInteraction } from '@/types/medical';
import type { FilteredPatientContext, PatientDataField } from '@/types/accessControl';
import { checkDrugInteractions } from '@/utils/drugApi';
import { suggestDrugAlternatives } from '@/utils/claudeApi';
import { useMedicalStore } from '@/store/medicalStore';
import { getFieldAccessibility } from '@/utils/patientDataFilter';
import { Plus, X, Check, AlertTriangle, ShieldAlert } from 'lucide-react';

interface SafetyGuardianAgentProps {
  status: AgentStatus;
  currentMedications: string[];
  interactions: DrugInteraction[];
  onInteractionsFound: (interactions: DrugInteraction[]) => void;
  onStatusChange: (status: AgentStatus) => void;
  filteredData: FilteredPatientContext | null;
  patientContext?: {
    conditions: Array<{ name: string; status: string }>;
    medications: Array<{ name: string; status: string }>;
    allergies: Array<{ name: string; criticality: string }>;
  };
}

interface DrugAlternative {
  drug: string;
  dose: string;
  whySafer: string;
  stillWatch: string;
}

const severityConfig = {
  dangerous: { label: '🔴 DANGEROUS', className: 'bg-destructive/15 text-destructive border-destructive/30' },
  caution: { label: '🟡 CAUTION', className: 'bg-caution/15 text-caution border-caution/30' },
  safe: { label: '🟢 SAFE', className: 'bg-safe/15 text-safe border-safe/30' },
};

export function SafetyGuardianAgent({
  status,
  currentMedications,
  interactions,
  onInteractionsFound,
  onStatusChange,
  filteredData,
  patientContext,
}: SafetyGuardianAgentProps) {
  const [drugInput, setDrugInput] = useState('');
  const [doseInput, setDoseInput] = useState('');
  const [alternatives, setAlternatives] = useState<DrugAlternative[]>([]);
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [lastInteraction, setLastInteraction] = useState<DrugInteraction | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const {
    safetyGuardian,
    toggleMedication,
    addSessionMedication,
    initializeMedications,
  } = useMedicalStore();

  // Check medication access
  const medicationAccess = filteredData 
    ? getFieldAccessibility(filteredData, 'current_medications')
    : { accessible: true, level: 'full' as const, isPartial: false };

  const allergiesAccess = filteredData
    ? getFieldAccessibility(filteredData, 'allergies')
    : { accessible: true, level: 'full' as const, isPartial: false };

  // Initialize medications from patient context
  useEffect(() => {
    if (patientContext?.medications && patientContext.medications.length > 0 && medicationAccess.accessible) {
      const medNames = patientContext.medications.map((m) => m.name);
      if (safetyGuardian.sessionMedications.length === 0) {
        initializeMedications(medNames);
      }
    }
  }, [patientContext, safetyGuardian.sessionMedications.length, initializeMedications, medicationAccess.accessible]);

  const allMedications = [
    ...safetyGuardian.sessionMedications,
    ...currentMedications
      .filter((m) => !safetyGuardian.sessionMedications.some((sm) => sm.name === m))
      .map((m) => ({ name: m, dose: '', source: 'fhir' as const })),
  ];

  const checkedCount = safetyGuardian.checkedMedications.length;
  const totalCount = allMedications.length;

  const handleCheck = useCallback(async () => {
    if (!drugInput.trim()) return;
    onStatusChange('thinking');
    setAlternatives([]);
    try {
      const result = await checkDrugInteractions(drugInput, safetyGuardian.checkedMedications);
      onInteractionsFound(result);

      // Check for dangerous or caution interactions and get alternatives
      const significantInteraction = result.find(
        (i) => i.severity === 'dangerous' || i.severity === 'caution'
      );
      if (significantInteraction) {
        setLastInteraction(significantInteraction);
        setLoadingAlternatives(true);
        try {
          const alts = await suggestDrugAlternatives(
            {
              patient: { id: '', name: '', age: 0, gender: '', birthDate: '' },
              conditions: patientContext?.conditions || [],
              medications: patientContext?.medications || [],
              allergies: patientContext?.allergies || [],
              encounters: [],
            },
            significantInteraction
          );
          setAlternatives(alts);
        } catch {
          // Silently fail for alternatives
        } finally {
          setLoadingAlternatives(false);
        }
      }

      onStatusChange('complete');
    } catch {
      onStatusChange('error');
    }
  }, [drugInput, safetyGuardian.checkedMedications, patientContext, onInteractionsFound, onStatusChange]);

  // Check for dangerous/caution interactions from auto-check (like warfarin demo)
  useEffect(() => {
    const significantInteraction = interactions.find(
      (i) => i.severity === 'dangerous' || i.severity === 'caution'
    );
    if (significantInteraction && !lastInteraction) {
      setLastInteraction(significantInteraction);
      setLoadingAlternatives(true);
      suggestDrugAlternatives(
        {
          patient: { id: '', name: '', age: 0, gender: '', birthDate: '' },
          conditions: patientContext?.conditions || [],
          medications: patientContext?.medications || [],
          allergies: patientContext?.allergies || [],
          encounters: [],
        },
        significantInteraction
      )
        .then((alts) => setAlternatives(alts))
        .catch(() => {})
        .finally(() => setLoadingAlternatives(false));
    }
  }, [interactions, patientContext, lastInteraction]);

  const handleAddMedication = () => {
    if (drugInput.trim()) {
      addSessionMedication({
        name: drugInput.trim(),
        dose: doseInput.trim(),
        source: 'session',
      });
      setDrugInput('');
      setDoseInput('');
      setShowAddForm(false);
    }
  };

  const handleAddSuggestedMedication = (alt: DrugAlternative) => {
    addSessionMedication({
      name: alt.drug,
      dose: alt.dose,
      source: 'suggested',
    });
  };

  const showAlternatives =
    alternatives.length > 0 && interactions.some((i) => i.severity === 'dangerous' || i.severity === 'caution');

  const lastResult = interactions.find(
    (i) => i.drug.toLowerCase() === drugInput.toLowerCase() || i.drug.toLowerCase() === lastInteraction?.drug.toLowerCase()
  );

  // Check if medication access is denied
  if (!medicationAccess.accessible) {
    return (
      <AgentCard
        step={3}
        title="Safety Guardian"
        subtitle="Drug Interaction Check"
        status={status}
      >
        <AccessDeniedMessage 
          field="Medication data" 
          reason={medicationAccess.reason || 'Medication access denied for current role/context'} 
        />
        <div className="mt-4 p-3 bg-destructive/10 rounded-md border border-destructive/20">
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-destructive mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-destructive">Medication Interaction Check Unavailable</p>
              <p className="text-xs text-muted-foreground mt-1">
                Drug interaction checking requires medication data access. 
                Request elevated access from your supervisor if needed.
              </p>
            </div>
          </div>
        </div>
      </AgentCard>
    );
  }

  return (
    <AgentCard
      step={3}
      title="Safety Guardian"
      subtitle="Drug Interaction Check"
      status={status}
    >
      <div className="space-y-4">
        {/* Access Level Indicator */}
        {medicationAccess.isPartial && (
          <PartialAccessMessage 
            field="Medications" 
            summary="Limited medication details available. Full interaction check may be restricted." 
          />
        )}

        {/* Allergies Warning */}
        {allergiesAccess.accessible && patientContext?.allergies && patientContext.allergies.length > 0 && (
          <div className="p-2 bg-destructive/10 rounded-md border border-destructive/20">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 text-destructive" />
              <span className="text-xs font-semibold text-destructive">Known Allergies</span>
              {!allergiesAccess.isPartial && <AccessLevelDot level="full" />}
              {allergiesAccess.isPartial && <AccessLevelDot level="partial" />}
            </div>
            <div className="flex flex-wrap gap-1">
              {patientContext.allergies.map((a, i) => (
                <span
                  key={i}
                  className="inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-mono-data bg-destructive/10 text-destructive border border-destructive/20"
                >
                  {a.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Medication Preview Checklist */}
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
            Active Medications
          </h4>
          <div className="flex items-center gap-2 mb-2">
            <p className="text-[10px] text-muted-foreground">Uncheck to exclude from analysis</p>
            {!medicationAccess.isPartial && <AccessLevelDot level="full" />}
            {medicationAccess.isPartial && <AccessLevelDot level="partial" />}
          </div>

          <div className="space-y-1 max-h-[120px] overflow-y-auto">
            {allMedications.map((med, i) => {
              const isChecked = safetyGuardian.checkedMedications.includes(med.name);
              return (
                <label
                  key={i}
                  className="flex items-center gap-2 px-2 py-1 rounded hover:bg-muted/50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleMedication(med.name)}
                    className="w-3 h-3 rounded"
                  />
                  <span className="text-xs flex-1">{med.name}</span>
                  {med.source !== 'fhir' && (
                    <span className="text-[10px] px-1 py-0.5 rounded bg-primary/15 text-primary">
                      {med.source === 'session' ? 'Session' : 'Suggested'}
                    </span>
                  )}
                </label>
              );
            })}
          </div>

          <div className="flex items-center justify-between mt-2 pt-2 border-t border-border">
            <span className="text-xs text-muted-foreground">
              {checkedCount} of {totalCount} medications included
            </span>
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center gap-1 text-xs text-primary hover:text-primary/80"
            >
              <Plus className="w-3 h-3" />
              Add Medication
            </button>
          </div>

          {/* Add Medication Inline Form */}
          {showAddForm && (
            <div className="mt-2 p-2 bg-muted/50 rounded-md space-y-2">
              <input
                type="text"
                value={drugInput}
                onChange={(e) => setDrugInput(e.target.value)}
                placeholder="Drug name"
                className="w-full bg-background border border-border rounded px-2 py-1 text-xs"
              />
              <input
                type="text"
                value={doseInput}
                onChange={(e) => setDoseInput(e.target.value)}
                placeholder="Dose"
                className="w-full bg-background border border-border rounded px-2 py-1 text-xs"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddMedication}
                  className="flex-1 px-2 py-1 rounded bg-primary text-primary-foreground text-xs"
                >
                  Add
                </button>
                <button
                  onClick={() => setShowAddForm(false)}
                  className="px-2 py-1 rounded border border-border text-xs"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Drug input */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
            Check New Medication
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={drugInput}
              onChange={(e) => setDrugInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
              placeholder="e.g. Warfarin"
              className="flex-1 bg-background border border-border rounded-md px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              onClick={handleCheck}
              disabled={!drugInput.trim() || status === 'thinking'}
              className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-40 transition-colors"
            >
              Check
            </button>
          </div>
        </div>

        {/* Current meds */}
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
            Active Medications
          </h4>
          <div className="flex flex-wrap gap-1">
            {currentMedications.map((med, i) => (
              <span
                key={i}
                className="inline-flex items-center rounded px-2 py-0.5 text-[10px] font-mono-data bg-secondary text-secondary-foreground"
              >
                {med}
              </span>
            ))}
          </div>
        </div>

        {/* Interactions */}
        {interactions.length > 0 && (
          <div className="space-y-2 mt-2">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Interaction Results
            </h4>
            {interactions.map((interaction, i) => {
              const config = severityConfig[interaction.severity];
              return (
                <div key={i} className={`rounded-md border p-3 ${config.className}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono-data font-semibold uppercase">
                      {config.label}
                    </span>
                  </div>
                  <p className="text-xs font-semibold">
                    {interaction.drug} × {interaction.interactsWith}
                  </p>
                  <p className="text-xs mt-1 opacity-80">{interaction.description}</p>

                  {/* Add Medication button based on result */}
                  {interaction.severity === 'safe' && (
                    <button className="mt-2 flex items-center gap-1 px-2 py-1 rounded bg-safe/15 text-safe text-xs">
                      <Check className="w-3 h-3" />
                      Add to Medication List
                    </button>
                  )}
                  {(interaction.severity === 'dangerous' || interaction.severity === 'caution') && (
                    <button className="mt-2 flex items-center gap-1 px-2 py-1 rounded bg-caution/15 text-caution text-xs">
                      <AlertTriangle className="w-3 h-3" />
                      Add with Warning
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Suggested Alternatives */}
        {showAlternatives && (
          <div className="space-y-2 mt-3 pt-3 border-t border-border">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Suggested Alternatives
            </h4>
            {loadingAlternatives ? (
              <div className="space-y-2">
                <div className="shimmer h-16 rounded" />
                <div className="shimmer h-16 rounded" />
              </div>
            ) : (
              <div className="space-y-2">
                {alternatives.map((alt, i) => (
                  <div key={i} className="rounded-md border border-border bg-card p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold text-foreground">{alt.drug}</span>
                      <span className="text-xs font-mono-data text-muted-foreground">{alt.dose}</span>
                    </div>
                    <p className="text-xs text-primary mb-1">{alt.whySafer}</p>
                    <p className="text-xs text-caution mb-2">Still watch for: {alt.stillWatch}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAddSuggestedMedication(alt)}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-primary/15 text-primary text-xs hover:bg-primary/25"
                      >
                        <Plus className="w-3 h-3" />
                        Add to Medication List
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {status === 'idle' && interactions.length === 0 && (
          <p className="text-xs text-muted-foreground">Enter a medication name to check for interactions.</p>
        )}
      </div>
    </AgentCard>
  );
}
