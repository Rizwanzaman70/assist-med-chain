// Zero Trust Gate Component
// Intercepts raw patient data and applies filtering before any agent sees it

import React, { useEffect, useState, useMemo } from 'react';
import { AlertTriangle, Shield, ShieldCheck, ShieldAlert } from 'lucide-react';
import type { ZeroTrustSession, FilteredPatientContext, AuditLogEntry, AccessRequest } from '../types/accessControl';
import type { PatientContext } from '../types/medical';
import { filterPatientData } from '../utils/patientDataFilter';
import { logAccess } from '../utils/auditLog';
import { getAccessPolicy, isSensitiveAccessCombo } from '../utils/accessPolicy';
import { Badge } from './ui/badge';
import { Card } from './ui/card';

interface ZeroTrustGateProps {
  patientId: string;
  rawPatientData: PatientContext | null;
  session: ZeroTrustSession;
  loading: boolean;
  onFilteredData: (filtered: FilteredPatientContext) => void;
  onAuditEntry: (entry: AuditLogEntry) => void;
  children: React.ReactNode;
}

/**
 * ZeroTrustGate - The data enforcement layer
 * 
 * This component:
 * 1. Intercepts raw patient data before any agent sees it
 * 2. Applies zero trust access policies to filter the data
 * 3. Logs the access for audit purposes
 * 4. Passes only filtered data downstream to agents
 * 5. Shows warnings for sensitive access combinations
 */
export function ZeroTrustGate({
  patientId,
  rawPatientData,
  session,
  loading,
  onFilteredData,
  onAuditEntry,
  children,
}: ZeroTrustGateProps) {
  const [filteredData, setFilteredData] = useState<FilteredPatientContext | null>(null);
  const [auditEntry, setAuditEntry] = useState<AuditLogEntry | null>(null);
  const [showSensitiveWarning, setShowSensitiveWarning] = useState(false);

  // Check if this is a sensitive access combination
  const isSensitive = useMemo(() => {
    if (!session.activeContext) return false;
    return isSensitiveAccessCombo(session.role, session.activeContext);
  }, [session.role, session.activeContext]);

  // Get the access policy for display - only depends on role and context strings
  const policy = useMemo(() => {
    if (!session.activeContext) return null;
    return getAccessPolicy(session.role, session.activeContext);
  }, [session.role, session.activeContext]);

  // Apply filtering when inputs change
  useEffect(() => {
    // Only process if we have all required data
    if (!rawPatientData || !session.activeContext || !patientId) {
      return;
    }

    // Use refs to avoid stale closures
    let isMounted = true;
    
    // Create access request
    const accessRequest: AccessRequest = {
      staffId: session.staffId,
      staffName: session.staffName,
      role: session.role,
      context: session.activeContext,
      patientId,
      timestamp: new Date().toISOString(),
    };

    // Apply the filter
    const filtered = filterPatientData(rawPatientData, accessRequest);
    const entry = logAccess(accessRequest, filtered);

    // Only update state if still mounted
    if (isMounted) {
      setFilteredData(filtered);
      setAuditEntry(entry);
      setShowSensitiveWarning(entry.flagged && !!entry.flagReason);
      
      // Notify parent components
      onFilteredData(filtered);
      onAuditEntry(entry);
    }

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawPatientData, patientId, session.activeContext, session.staffId, session.staffName, session.role]);

  // No session - render children without filtering (auth is handled by Dashboard)
  if (!session.authenticated || !session.activeContext) {
    return <>{children}</>;
  }

  // No patient data yet - render children anyway, agents will show appropriate UI
  if (!rawPatientData && !loading) {
    return <>{children}</>;
  }

  // Show loading indicator overlay while data is being fetched
  if (loading) {
    return (
      <div className="relative">
        {/* Loading overlay - children are still visible */}
        <div className="absolute inset-0 bg-background/50 backdrop-blur-sm flex items-center justify-center z-10">
          <Card className="max-w-xs w-full p-4 text-center shadow-lg">
            <Shield className="w-6 h-6 mx-auto mb-2 text-primary animate-pulse" />
            <p className="text-sm font-medium">Applying access controls...</p>
            <p className="text-xs text-muted-foreground mt-1">Loading patient data</p>
          </Card>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Sensitive Access Warning */}
      {showSensitiveWarning && auditEntry?.flagReason && (
        <div className="bg-amber-500/10 border border-amber-500/50 rounded-lg p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="font-semibold text-amber-500 text-sm">Sensitive Access Flagged</h4>
            <p className="text-sm text-amber-500/80 mt-1">{auditEntry.flagReason}</p>
            <p className="text-xs text-muted-foreground mt-2">
              This access combination has been logged for review.
            </p>
          </div>
        </div>
      )}

      {/* Access Summary Badge */}
      {policy && (
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Access Controlled
          </Badge>
          <Badge variant="secondary">
            {policy.permissions.filter((p) => p.level !== 'denied').length} fields accessible
          </Badge>
          {policy.sensitiveAccessFlag && (
            <Badge variant="destructive" className="gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              Sensitive Combo
            </Badge>
          )}
        </div>
      )}

      {/* Pass filtered data indicator */}
      {filteredData && (
        <div className="text-xs text-muted-foreground border-t pt-3 mt-3">
          <div className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5" />
            <span>
              Patient data filtered by Zero Trust Access Control |{' '}
              {filteredData.partialFields.length} partial,{' '}
              {filteredData.redactedFields.length} redacted
            </span>
          </div>
        </div>
      )}

      {/* Render children with filtered context */}
      {children}
    </div>
  );
}

/**
 * Access denied message component
 */
export function AccessDeniedMessage({ 
  field, 
  reason 
}: { 
  field: string; 
  reason?: string 
}) {
  return (
    <div className="bg-muted/50 rounded-md p-3 border border-dashed border-muted-foreground/20">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Shield className="w-4 h-4" />
        <span className="text-sm font-medium">
          {field} - Access Denied
        </span>
      </div>
      {reason && (
        <p className="text-xs text-muted-foreground/70 mt-1 ml-6">
          {reason}
        </p>
      )}
    </div>
  );
}

/**
 * Partial access message component
 */
export function PartialAccessMessage({ 
  field, 
  summary 
}: { 
  field: string; 
  summary?: string 
}) {
  return (
    <div className="bg-amber-500/5 rounded-md p-3 border border-amber-500/20">
      <div className="flex items-center gap-2 text-amber-600">
        <ShieldAlert className="w-4 h-4" />
        <span className="text-sm font-medium">
          {field} - Partial Access
        </span>
      </div>
      {summary && (
        <p className="text-xs text-amber-600/80 mt-1 ml-6">
          {summary}
        </p>
      )}
    </div>
  );
}
