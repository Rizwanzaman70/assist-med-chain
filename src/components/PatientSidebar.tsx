import type { PatientContext } from '@/types/medical';
import { User, Search } from 'lucide-react';

interface PatientSidebarProps {
  patientId: string;
  onPatientIdChange: (id: string) => void;
  onSearch: () => void;
  patientContext: PatientContext | null;
  loading: boolean;
}

export function PatientSidebar({ patientId, onPatientIdChange, onSearch, patientContext, loading }: PatientSidebarProps) {
  return (
    <aside className="w-[280px] shrink-0 surface-card border-r border-border/50 flex flex-col h-full">
      {/* Search */}
      <div className="p-4 border-b border-border/50">
        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
          Patient ID
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={patientId}
            onChange={(e) => onPatientIdChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSearch()}
            placeholder="smart-1288992"
            className="flex-1 bg-background border border-border rounded-md px-3 py-1.5 text-sm font-mono-data text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <button
            onClick={onSearch}
            disabled={loading}
            className="p-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Patient Summary */}
      <div className="flex-1 overflow-auto p-4">
        {loading && (
          <div className="space-y-3">
            <div className="shimmer h-12 rounded-lg" />
            <div className="shimmer h-4 rounded w-3/4" />
            <div className="shimmer h-4 rounded w-1/2" />
          </div>
        )}

        {!loading && !patientContext && (
          <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
            <User className="h-8 w-8 mb-2 opacity-30" />
            <p className="text-xs">No patient loaded</p>
          </div>
        )}

        {!loading && patientContext && (
          <div className="space-y-4">
            {/* Patient header */}
            <div className="surface-elevated rounded-lg p-3">
              <h3 className="text-sm font-semibold text-foreground">{patientContext.patient.name}</h3>
              <div className="flex items-center gap-3 mt-1.5">
                <span className="text-xs text-muted-foreground">
                  {patientContext.patient.age}y {patientContext.patient.gender}
                </span>
                <span className="font-mono-data text-[10px] text-primary">
                  ID: {patientContext.patient.id}
                </span>
              </div>
            </div>

            {/* Vitals placeholder */}
            <div>
              <h4 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Latest Vitals
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'HR', value: '88 bpm' },
                  { label: 'BP', value: '142/90' },
                  { label: 'O₂', value: '96%' },
                  { label: 'Temp', value: '36.8°C' },
                ].map((v) => (
                  <div key={v.label} className="surface-elevated rounded-md p-2 text-center">
                    <p className="text-[10px] text-muted-foreground">{v.label}</p>
                    <p className="text-xs font-semibold font-mono-data text-foreground">{v.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick conditions */}
            <div>
              <h4 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Active Conditions
              </h4>
              <div className="space-y-1">
                {patientContext.conditions.slice(0, 4).map((c, i) => (
                  <div key={i} className="text-xs text-foreground/80 flex items-center gap-1.5">
                    <div className="h-1 w-1 rounded-full bg-caution shrink-0" />
                    {c.name}
                  </div>
                ))}
              </div>
            </div>

            {/* Medications count */}
            <div className="surface-elevated rounded-md p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Medications</span>
                <span className="text-xs font-semibold font-mono-data text-primary">{patientContext.medications.length}</span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Allergies</span>
                <span className="text-xs font-semibold font-mono-data text-destructive">{patientContext.allergies.length}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
