// Context Selector Component
// Select clinical context before accessing patient data

import React, { useState, useMemo } from 'react';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle2, 
  Stethoscope, 
  Brain, 
  ClipboardList, 
  Pill, 
  Activity,
  ChevronRight,
  Loader2
} from 'lucide-react';
import type { ClinicalContext, ClinicalRole, AccessPolicy } from '../types/accessControl';
import { CONTEXT_METADATA, ROLE_METADATA } from '../types/accessControl';
import { getAccessPolicy, isSensitiveAccessCombo, getAccessSummary } from '../utils/accessPolicy';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

// Icon mapping for contexts
const contextIcons: Record<ClinicalContext, React.ReactNode> = {
  trauma_emergency: <AlertTriangle className="w-6 h-6" />,
  routine_checkup: <Stethoscope className="w-6 h-6" />,
  mental_health_crisis: <Brain className="w-6 h-6" />,
  pre_op_assessment: <ClipboardList className="w-6 h-6" />,
  medication_review: <Pill className="w-6 h-6" />,
  post_op_follow_up: <Activity className="w-6 h-6" />,
};

const contextColors: Record<ClinicalContext, { bg: string; border: string; text: string }> = {
  trauma_emergency: { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-600' },
  routine_checkup: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-600' },
  mental_health_crisis: { bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-600' },
  pre_op_assessment: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-600' },
  medication_review: { bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-600' },
  post_op_follow_up: { bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', text: 'text-cyan-600' },
};

interface ContextSelectorProps {
  role: ClinicalRole;
  staffName: string;
  onContextSelect: (context: ClinicalContext) => void;
  onLogout: () => void;
}

export function ContextSelector({ role, staffName, onContextSelect, onLogout }: ContextSelectorProps) {
  const [selectedContext, setSelectedContext] = useState<ClinicalContext | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const roleMetadata = ROLE_METADATA[role];

  // Get preview of what data will be accessible for selected context
  const accessPreview = useMemo(() => {
    if (!selectedContext) return null;
    return getAccessSummary(role, selectedContext);
  }, [role, selectedContext]);

  // Check if the combination is sensitive
  const isSensitive = useMemo(() => {
    if (!selectedContext) return false;
    return isSensitiveAccessCombo(role, selectedContext);
  }, [role, selectedContext]);

  // Get the policy for selected context
  const policy = useMemo(() => {
    if (!selectedContext) return null;
    return getAccessPolicy(role, selectedContext);
  }, [role, selectedContext]);

  const handleConfirm = async () => {
    if (!selectedContext) return;
    setIsLoading(true);
    // Simulate brief processing
    await new Promise((resolve) => setTimeout(resolve, 300));
    onContextSelect(selectedContext);
    setIsLoading(false);
  };

  const allContexts = Object.values(CONTEXT_METADATA);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Select Clinical Context</h1>
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline">{roleMetadata.label}</Badge>
            <span>•</span>
            <span>Welcome, {staffName}</span>
          </div>
          <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
            Choose the clinical context for this session. Your access to patient data will be 
            filtered based on your role and selected context.
          </p>
        </div>

        {/* Context Selection Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {allContexts.map((ctx) => {
            const colors = contextColors[ctx.context];
            const isSelected = selectedContext === ctx.context;
            
            return (
              <Card
                key={ctx.context}
                className={`
                  p-4 cursor-pointer transition-all
                  ${isSelected 
                    ? `border-primary shadow-md ${colors.bg}` 
                    : 'hover:border-muted-foreground/50 hover:shadow-sm'
                  }
                `}
                onClick={() => setSelectedContext(ctx.context)}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${colors.bg} ${colors.text}`}>
                    {contextIcons[ctx.context]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-sm">{ctx.label}</h3>
                      {isSelected && (
                        <CheckCircle2 className={`w-5 h-5 ${colors.text}`} />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {ctx.description}
                    </p>
                    
                    {/* Access preview when selected */}
                    {isSelected && accessPreview && (
                      <div className="mt-3 pt-3 border-t border-current/10">
                        <div className="flex items-center gap-2 mb-2">
                          <Shield className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs font-medium text-muted-foreground">
                            Access Preview
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {accessPreview.fullCount > 0 && (
                            <Badge 
                              variant="secondary" 
                              className="text-[10px]"
                            >
                              {accessPreview.fullCount} full access
                            </Badge>
                          )}
                          {accessPreview.partialCount > 0 && (
                            <Badge 
                              variant="outline" 
                              className="text-[10px]"
                            >
                              {accessPreview.partialCount} partial
                            </Badge>
                          )}
                          {accessPreview.deniedCount > 0 && (
                            <Badge 
                              variant="destructive" 
                              className="text-[10px]"
                            >
                              {accessPreview.deniedCount} restricted
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Sensitive Access Warning */}
        {isSensitive && policy?.sensitiveAccessMessage && (
          <div className="mt-4 p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5" />
              <div>
                <h4 className="font-semibold text-amber-500 text-sm">Sensitive Access Combination</h4>
                <p className="text-xs text-amber-500/80 mt-1">
                  {policy.sensitiveAccessMessage}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  This access combination will be flagged in the audit log for review.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Access Detail Panel */}
        {selectedContext && policy && (
          <div className="mt-4 p-4 rounded-lg bg-muted/50 border">
            <h4 className="text-sm font-semibold mb-3">Field-Level Access</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
              {policy.permissions.map((perm) => (
                <div 
                  key={perm.field}
                  className="flex items-center gap-1.5"
                >
                  {perm.level === 'full' ? (
                    <CheckCircle2 className="w-3 h-3 text-green-500" />
                  ) : perm.level === 'partial' ? (
                    <div className="w-3 h-3 rounded-full bg-amber-500/30 border border-amber-500" />
                  ) : (
                    <div className="w-3 h-3 rounded-full bg-red-500/30 border border-red-500" />
                  )}
                  <span className="text-muted-foreground capitalize truncate">
                    {perm.field.replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={onLogout}
            className="text-muted-foreground"
          >
            End Session
          </Button>
          
          <Button
            onClick={handleConfirm}
            disabled={!selectedContext || isLoading}
            className="gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Confirming...
              </>
            ) : (
              <>
                Confirm Context
                <ChevronRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </div>

        {/* Footer Note */}
        <div className="mt-6 text-center">
          <p className="text-xs text-muted-foreground">
            Access context can be changed at any time during the session.
            All access is logged for security and compliance.
          </p>
        </div>
      </div>
    </div>
  );
}
