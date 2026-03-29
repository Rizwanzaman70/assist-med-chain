// Action Agent - Modified for Zero Trust Access Control
// Document generation with filtered data awareness

import { useState } from 'react';
import { AgentCard } from './AgentCard';
import { AccessLevelDot } from './AccessIndicator';
import type { AgentStatus, ActionOutputs } from '@/types/medical';
import type { FilteredPatientContext } from '@/types/accessControl';
import { Shield, AlertCircle } from 'lucide-react';

interface ActionAgentProps {
  status: AgentStatus;
  outputs: ActionOutputs | null;
  filteredData: FilteredPatientContext | null;
}

const tabs = [
  { key: 'dischargeSummary' as const, label: 'Discharge Summary' },
  { key: 'referralLetter' as const, label: 'Referral Letter' },
  { key: 'priorAuth' as const, label: 'Prior Auth' },
];

export function ActionAgent({ status, outputs, filteredData }: ActionAgentProps) {
  const [activeTab, setActiveTab] = useState<keyof ActionOutputs>('dischargeSummary');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!outputs) return;
    navigator.clipboard.writeText(outputs[activeTab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Calculate access summary
  const grantedCount = filteredData?.permissions.filter((p) => p.level !== 'denied').length || 0;
  const redactedCount = filteredData?.redactedFields.length || 0;

  return (
    <AgentCard
      step={5}
      title="Action Agent"
      subtitle="Document Generation"
      status={status}
    >
      {/* Zero Trust Access Indicator */}
      {filteredData && (
        <div className="mb-3 p-2 bg-muted/30 rounded-md border">
          <div className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-primary" />
            <span className="text-[10px] text-muted-foreground">
              {grantedCount} fields accessible
            </span>
            {redactedCount > 0 && (
              <>
                <span className="text-muted-foreground">•</span>
                <span className="text-[10px] text-amber-500">{redactedCount} restricted</span>
              </>
            )}
          </div>
        </div>
      )}

      {status === 'idle' && (
        <p className="text-xs text-muted-foreground">Waiting for SOAP note…</p>
      )}
      {status === 'thinking' && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="animate-pulse">Generating documents...</div>
        </div>
      )}
      {status === 'complete' && outputs && (
        <div className="space-y-3">
          {/* Tabs */}
          <div className="flex gap-1 border-b border-border/50 pb-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                  activeTab === tab.key
                    ? 'bg-primary/15 text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="relative">
            <button
              onClick={handleCopy}
              className="absolute top-0 right-0 px-2 py-1 rounded text-[10px] text-muted-foreground hover:text-foreground transition-colors"
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
            <pre className="text-xs text-foreground/90 whitespace-pre-wrap font-mono-data leading-relaxed max-h-[400px] overflow-auto pr-12">
              {outputs[activeTab]}
            </pre>
          </div>

          {/* Restricted Data Disclaimer */}
          {filteredData && (filteredData.redactedFields.length > 0 || filteredData.partialFields.length > 0) && (
            <div className="mt-2 pt-2 border-t border-border">
              <div className="flex items-start gap-2 text-[10px] text-muted-foreground">
                <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <p className="italic">
                  Document generated with restricted data access — verify completeness with treating clinician.
                  {filteredData.redactedFields.length > 0 && (
                    <> {filteredData.redactedFields.length} data fields were inaccessible.</>
                  )}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
      {status === 'error' && (
        <p className="text-xs text-destructive">Failed to generate documents.</p>
      )}
    </AgentCard>
  );
}
