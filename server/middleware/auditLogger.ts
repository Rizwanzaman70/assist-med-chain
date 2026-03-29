/**
 * Audit Logger Middleware
 * Records who logs in, what they interact with, and what they view
 */

// AUDIT LOG ADDITION
import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

// AUDIT LOG ADDITION - Audit log entry interface
export interface AuditLogEntry {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: 'LOGIN' | 'LOGOUT' | 'VIEW' | 'CLICK' | 'ADD' | 'DELETE' | 'SEARCH' | 'KEY_VERIFIED' | 'KEY_FAILED';
  resource: string;
  detail: string;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
}

// AUDIT LOG ADDITION - In-memory audit store (replace with database in production)
const auditStore: AuditLogEntry[] = [];

// AUDIT LOG ADDITION - Generate unique ID
function generateId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `log_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

// AUDIT LOG ADDITION - Core logging function
export function logAction(
  req: Request,
  action: AuditLogEntry['action'],
  resource: string,
  detail: string
): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: generateId(),
    userId: req.session?.userId || req.user?.id || 'unknown',
    userName: (req.user as any)?.name || (req.user as any)?.email || 'Unknown User',
    userRole: (req.user as any)?.role || 'unknown',
    action,
    resource,
    detail,
    ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
    userAgent: req.get('User-Agent') || 'unknown',
    timestamp: new Date().toISOString(),
  };

  auditStore.push(entry);
  console.log(`[AUDIT] ${entry.timestamp} | ${entry.action} | ${entry.userName} (${entry.userRole}) | ${entry.resource} | ${entry.detail}`);

  return entry;
}

// AUDIT LOG ADDITION - Get all entries (for internal use)
export function getAllAuditEntries(): AuditLogEntry[] {
  return [...auditStore].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

// AUDIT LOG ADDITION - Paginated + filtered query
export function queryAuditEntries(options: {
  page?: number;
  limit?: number;
  userId?: string;
  action?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}): { entries: AuditLogEntry[]; total: number; page: number; totalPages: number } {
  const { page = 1, limit = 50, userId, action, dateFrom, dateTo, search } = options;

  let filtered = getAllAuditEntries();

  // Filter by userId
  if (userId) {
    filtered = filtered.filter((e) => e.userId === userId);
  }

  // Filter by action
  if (action) {
    filtered = filtered.filter((e) => e.action === action);
  }

  // Filter by date range
  if (dateFrom) {
    const from = new Date(dateFrom);
    filtered = filtered.filter((e) => new Date(e.timestamp) >= from);
  }
  if (dateTo) {
    const to = new Date(dateTo);
    to.setHours(23, 59, 59, 999);
    filtered = filtered.filter((e) => new Date(e.timestamp) <= to);
  }

  // Search in userName and detail
  if (search) {
    const term = search.toLowerCase();
    filtered = filtered.filter(
      (e) =>
        e.userName.toLowerCase().includes(term) ||
        e.detail.toLowerCase().includes(term)
    );
  }

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const entries = filtered.slice(start, start + limit);

  return { entries, total, page, totalPages };
}

// AUDIT LOG ADDITION - Get stats for dashboard
export function getAuditStats(): {
  totalLoginsToday: number;
  activeUsersNow: number;
  failedKeyAttemptsToday: number;
  mostActiveUserToday: string;
} {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayEntries = auditStore.filter((e) => new Date(e.timestamp) >= today);

  const loginsToday = todayEntries.filter((e) => e.action === 'LOGIN');
  const uniqueUsers = new Set(todayEntries.map((e) => e.userId));
  const keyFailedToday = todayEntries.filter((e) => e.action === 'KEY_FAILED');

  // Most active user today
  const userCounts: Record<string, { count: number; name: string }> = {};
  for (const entry of todayEntries) {
    if (!userCounts[entry.userId]) {
      userCounts[entry.userId] = { count: 0, name: entry.userName };
    }
    userCounts[entry.userId].count++;
  }

  let mostActiveUser = 'N/A';
  let maxCount = 0;
  for (const [, data] of Object.entries(userCounts)) {
    if (data.count > maxCount) {
      maxCount = data.count;
      mostActiveUser = data.name;
    }
  }

  return {
    totalLoginsToday: loginsToday.length,
    activeUsersNow: uniqueUsers.size,
    failedKeyAttemptsToday: keyFailedToday.length,
    mostActiveUserToday: mostActiveUser,
  };
}

// AUDIT LOG ADDITION - Get count of KEY_FAILED in last hour
export function getRecentKeyFailuresCount(): number {
  const oneHourAgo = new Date(Date.now() - 3600_000);
  return auditStore.filter(
    (e) => e.action === 'KEY_FAILED' && new Date(e.timestamp) >= oneHourAgo
  ).length;
}

// AUDIT LOG ADDITION - Export CSV
export function exportAuditCSV(): string {
  const headers = ['ID', 'Timestamp', 'User ID', 'User Name', 'Role', 'Action', 'Resource', 'Detail', 'IP Address', 'User Agent'];
  const rows = getAllAuditEntries().map((e) => [
    e.id,
    e.timestamp,
    e.userId,
    e.userName,
    e.userRole,
    e.action,
    e.resource,
    e.detail,
    e.ipAddress,
    e.userAgent,
  ]);

  return [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');
}

// AUDIT LOG ADDITION - Auto-log middleware factories

/**
 * Middleware that logs VIEW actions for patient routes
 * Usage: app.get('/patients/:id', autoLogView, handler)
 */
export function autoLogView(req: Request, res: Response, next: NextFunction): void {
  const patientId = req.params.id;
  if (patientId) {
    logAction(req, 'VIEW', `patient:${patientId}`, `Viewed patient record ${patientId}`);
  }
  next();
}

/**
 * Middleware that logs ADD actions for patient creation
 */
export function autoLogAdd(req: Request, res: Response, next: NextFunction): void {
  logAction(req, 'ADD', 'patient', 'Added new patient');
  next();
}

/**
 * Middleware that logs DELETE actions for patient removal
 */
export function autoLogDelete(req: Request, res: Response, next: NextFunction): void {
  const patientId = req.params.id;
  logAction(req, 'DELETE', `patient:${patientId}`, `Deleted patient ${patientId}`);
  next();
}
