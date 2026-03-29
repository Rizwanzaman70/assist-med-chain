// Patient Intel Agent - Modified for Zero Trust Access Control
// Receives filtered patient data only

import { AgentCard } from './AgentCard';
import { AccessDeniedMessage, PartialAccessMessage } from './ZeroTrustGate';
import { AccessLevelDot } from './AccessIndicator';
import type { AgentStatus, PatientContext } from '@/types/medical';
import type { FilteredPatientContext, PatientDataField } from '@/types/accessControl';
import { getFieldAccessibility } from '@/utils/patientDataFilter';

interface PatientIntelAgentProps {
  status: AgentStatus;
  patientContext: PatientContext | null;
  filteredData: FilteredPatientContext | null;
}

// Helper to check field accessibility and show appropriate indicator
function FieldSection({ 
  title, 
  field, 
  filteredData, 
  children 
}: { 
  title: string;
  field: PatientDataField;
  filteredData: FilteredPatientContext | null;
  children: React.ReactNode;
}) {
  if (!filteredData) {
    return (
      <div>
        <div className="flex items-center gap-2 mb-2">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</h4>
        </div>
        {children}
      </div>
    );
  }

  const { accessible, level, reason } = getFieldAccessibility(filteredData, field);

  if (!accessible) {
    return (
      <div>
        <div className="flex items-center gap-2 mb-2">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</h4>
          <AccessLevelDot level="denied" />
        </div>
        <AccessDeniedMessage field={title} reason={reason} />
      </div>
    );
  }

  if (level === 'partial') {
    return (
      <div>
        <div className="flex items-center gap-2 mb-2">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</h4>
          <AccessLevelDot level="partial" />
        </div>
        {children}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</h4>
        <AccessLevelDot level="full" />
      </div>
      {children}
    </div>
  );
}

export function PatientIntelAgent({ status, patientContext, filteredData }: PatientIntelAgentProps) {
  // Extract data from filtered context if available
  const conditions = filteredData?.data.active_conditions as Array<{ name: string; status: string }> | null;
  const medications = filteredData?.data.current_medications as Array<{ name: string; status: string }> | null;
  const allergies = filteredData?.data.allergies as Array<{ name: string; criticality: string }> | null;
  const encounters = filteredData?.data.vitals as Array<{ type: string; date: string; status: string }> | null;

  return (
    <AgentCard
      step={1}
      title="Patient Intel"
      subtitle="FHIR Data Retrieval"
      status={status}
    >
      {status === 'idle' && (
        <p className="text-sm text-muted-foreground">Waiting for patient ID…</p>
      )}
      {status === 'thinking' && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="animate-pulse">Retrieving patient data...</div>
        </div>
      )}
      {(status === 'complete' || status === 'error') && patientContext && (
        <div className="space-y-4 text-sm">
          {/* Demographics */}
          {filteredData?.data.demographics && (
            <FieldSection title="Patient" field="demographics" filteredData={filteredData}>
              <div className="space-y-1">
                {(filteredData.data.demographics as Record<string, unknown>) && (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-xs">
                        {(filteredData.data.demographics as Record<string, unknown>).name as string}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {(filteredData.data.demographics as Record<string, unknown>).age as number} y/o
                      </span>
                      <span className="text-muted-foreground text-xs capitalize">
                        {(filteredData.data.demographics as Record<string, unknown>).gender as string}
                      </span>
                    </div>
                    {(filteredData.data.demographics as Record<string, unknown>).birthDateRestricted && (
                      <p className="text-[10px] text-amber-500">Date of Birth: Restricted</p>
                    )}
                  </>
                )}
              </div>
            </FieldSection>
          )}

          {/* Active Conditions */}
          <FieldSection title="Active Conditions" field="active_conditions" filteredData={filteredData}>
            {conditions && conditions.length > 0 ? (
              <div className="space-y-1">
                {conditions.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-caution shrink-0" />
                    <span className="text-foreground text-xs">{c.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No active conditions</p>
            )}
          </FieldSection>

          {/* Current Medications */}
          <FieldSection title="Current Medications" field="current_medications" filteredData={filteredData}>
            {medications && medications.length > 0 ? (
              <div className="space-y-1">
                {medications.map((m, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="font-mono-data text-xs text-primary">{m.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No active medications</p>
            )}
          </FieldSection>

          {/* Allergies */}
          <FieldSection title="Allergies" field="allergies" filteredData={filteredData}>
            {allergies && allergies.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {allergies.map((a, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-mono-data bg-destructive/10 text-destructive border border-destructive/20"
                  >
                    {a.name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No known allergies</p>
            )}
          </FieldSection>

          {/* Recent Encounters */}
          <FieldSection title="Last 3 Encounters" field="vitals" filteredData={filteredData}>
            {encounters && encounters.length > 0 ? (
              <div className="space-y-1.5">
                {encounters.slice(0, 3).map((e, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="text-foreground">{e.type}</span>
                    <span className="font-mono-data text-muted-foreground">
                      {new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No recent encounters</p>
            )}
          </FieldSection>

          {/* Access Note */}
          {filteredData && (
            <div className="pt-2 border-t text-[10px] text-muted-foreground">
              <span className="italic">
                Displaying data within your access level. 
                {filteredData.redactedFields.length > 0 && (
                  <> {filteredData.redactedFields.length} fields restricted.</>
                )}
              </span>
            </div>
          )}
        </div>
      )}
      {status === 'error' && (
        <p className="text-sm text-destructive">Failed to fetch patient data.</p>
      )}
    </AgentCard>
  );
}
