// Zero Trust Audit Log
// In-memory audit logging - replace with API call in production

import type {
  AuditLogEntry,
  AccessRequest,
  FilteredPatientContext,
  ClinicalRole,
  PatientDataField,
} from '../types/accessControl';
import { isSensitiveAccessCombo } from './accessPolicy';

// In-memory audit store
const auditStore: AuditLogEntry[] = [];

/**
 * Generate a unique ID for audit entries
 */
function generateAuditId(): string {
  // Use crypto.randomUUID() if available, otherwise fallback
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  // Fallback for environments without crypto.randomUUID
  return `audit_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Determine if an access event should be flagged
 */
function determineFlagStatus(
  request: AccessRequest,
  filtered: FilteredPatientContext
): { flagged: boolean; reason?: string } {
  // Flag 1: Sensitive access combination
  if (isSensitiveAccessCombo(request.role, request.context)) {
    let reason = `Sensitive access combination: ${request.role} in ${request.context} context`;
    
    if (request.role === 'psychiatrist' && 
        request.context !== 'mental_health_crisis' && 
        request.context !== 'medication_review') {
      reason = 'Psychiatrist accessing non-mental-health context - heightened scrutiny required';
    } else if (request.role === 'admin_staff') {
      reason = 'Admin staff accessing clinical context - requires documented business justification';
    } else if (request.role === 'surgeon' && 
               request.context !== 'pre_op_assessment' && 
               request.context !== 'post_op_follow_up') {
      reason = 'Surgeon accessing non-surgical context - requires clinical justification';
    }
    
    return { flagged: true, reason };
  }

  // Flag 2: Admin accessing clinical data
  if (request.role === 'admin_staff' && filtered.redactedFields.length < 10) {
    // Admin accessing more than just billing - flag for review
    const clinicalFieldsAccessed = filtered.permissions
      .filter((p) => p.level !== 'denied')
      .filter((p) => !['demographics', 'billing_insurance', 'emergency_contact'].includes(p.field));
    
    if (clinicalFieldsAccessed.length > 0) {
      return {
        flagged: true,
        reason: `Admin staff accessed clinical fields: ${clinicalFieldsAccessed.map((f) => f.field).join(', ')}`,
      };
    }
  }

  // Flag 3: High number of redacted fields (potential data hiding attempt)
  if (filtered.redactedFields.length > 10) {
    return {
      flagged: true,
      reason: `Unusually high number of restricted fields (${filtered.redactedFields.length}) - review recommended`,
    };
  }

  return { flagged: false };
}

/**
 * Log a patient data access event
 */
export function logAccess(
  request: AccessRequest,
  filtered: FilteredPatientContext
): AuditLogEntry {
  const { flagged, reason } = determineFlagStatus(request, filtered);

  const fieldsGranted: PatientDataField[] = [];
  const fieldsBlocked: PatientDataField[] = [];

  for (const perm of filtered.permissions) {
    if (perm.level !== 'denied') {
      fieldsGranted.push(perm.field);
    } else {
      fieldsBlocked.push(perm.field);
    }
  }

  const entry: AuditLogEntry = {
    id: generateAuditId(),
    staffId: request.staffId,
    staffName: request.staffName,
    role: request.role,
    context: request.context,
    patientId: request.patientId,
    timestamp: new Date().toISOString(),
    justification: request.justification,
    fieldsGranted,
    fieldsBlocked,
    flagged,
    flagReason: reason,
  };

  // Add to in-memory store
  auditStore.push(entry);

  // In production, this would be an API call:
  // await fetch('/api/audit/log', { method: 'POST', body: JSON.stringify(entry) });

  return entry;
}

/**
 * Get all audit log entries
 */
export function getAuditLog(): AuditLogEntry[] {
  // In production, this would be an API call:
  // const response = await fetch('/api/audit');
  // return response.json();
  return [...auditStore].sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

/**
 * Get audit log entries for a specific patient
 */
export function getAuditLogForPatient(patientId: string): AuditLogEntry[] {
  return auditStore
    .filter((entry) => entry.patientId === patientId)
    .sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
}

/**
 * Get audit log entries for a specific staff member
 */
export function getAuditLogForStaff(staffId: string): AuditLogEntry[] {
  return auditStore
    .filter((entry) => entry.staffId === staffId)
    .sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
}

/**
 * Get all flagged audit entries
 */
export function getFlaggedEntries(): AuditLogEntry[] {
  return auditStore
    .filter((entry) => entry.flagged)
    .sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
}

/**
 * Get audit entries filtered by role
 */
export function getAuditLogByRole(role: ClinicalRole): AuditLogEntry[] {
  return auditStore
    .filter((entry) => entry.role === role)
    .sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
}

/**
 * Get audit entries within a date range
 */
export function getAuditLogByDateRange(
  startDate: Date,
  endDate: Date
): AuditLogEntry[] {
  return auditStore
    .filter((entry) => {
      const entryDate = new Date(entry.timestamp);
      return entryDate >= startDate && entryDate <= endDate;
    })
    .sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
}

/**
 * Get audit statistics
 */
export function getAuditStats(): {
  totalEntries: number;
  flaggedEntries: number;
  entriesByRole: Record<ClinicalRole, number>;
  entriesByContext: Record<string, number>;
  recentFlaggedCount: number;
} {
  const entriesByRole: Record<string, number> = {};
  const entriesByContext: Record<string, number> = {};

  let flaggedCount = 0;
  const recentCutoff = new Date();
  recentCutoff.setHours(recentCutoff.getHours() - 24);
  let recentFlaggedCount = 0;

  for (const entry of auditStore) {
    // Count by role
    entriesByRole[entry.role] = (entriesByRole[entry.role] || 0) + 1;

    // Count by context
    entriesByContext[entry.context] = (entriesByContext[entry.context] || 0) + 1;

    // Count flagged
    if (entry.flagged) {
      flaggedCount++;
      if (new Date(entry.timestamp) >= recentCutoff) {
        recentFlaggedCount++;
      }
    }
  }

  return {
    totalEntries: auditStore.length,
    flaggedEntries: flaggedCount,
    entriesByRole: entriesByRole as Record<ClinicalRole, number>,
    entriesByContext,
    recentFlaggedCount,
  };
}

/**
 * Clear the audit log (for testing only)
 */
export function clearAuditLog(): void {
  auditStore.length = 0;
}

/**
 * Export audit log as CSV
 */
export function exportAuditLogAsCSV(entries?: AuditLogEntry[]): string {
  const logsToExport = entries || getAuditLog();
  
  const headers = [
    'ID',
    'Timestamp',
    'Staff ID',
    'Staff Name',
    'Role',
    'Context',
    'Patient ID',
    'Fields Granted',
    'Fields Blocked',
    'Flagged',
    'Flag Reason',
    'Justification',
  ];

  const rows = logsToExport.map((entry) => [
    entry.id,
    entry.timestamp,
    entry.staffId,
    entry.staffName,
    entry.role,
    entry.context,
    entry.patientId,
    entry.fieldsGranted.join('; '),
    entry.fieldsBlocked.join('; '),
    entry.flagged ? 'Yes' : 'No',
    entry.flagReason || '',
    entry.justification || '',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => 
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');

  return csvContent;
}

/**
 * Trigger download of audit log as CSV
 */
export function downloadAuditLogCSV(entries?: AuditLogEntry[]): void {
  const csv = exportAuditLogAsCSV(entries);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `audit_log_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
}

/**
 * Get unique patients accessed in audit log
 */
export function getUniquePatientsAccessed(): string[] {
  const patientIds = new Set<string>();
  for (const entry of auditStore) {
    patientIds.add(entry.patientId);
  }
  return Array.from(patientIds);
}

/**
 * Get unique staff who accessed data
 */
export function getUniqueStaffMembers(): Array<{ staffId: string; staffName: string }> {
  const staffMap = new Map<string, string>();
  for (const entry of auditStore) {
    staffMap.set(entry.staffId, entry.staffName);
  }
  return Array.from(staffMap.entries()).map(([staffId, staffName]) => ({
    staffId,
    staffName,
  }));
}
