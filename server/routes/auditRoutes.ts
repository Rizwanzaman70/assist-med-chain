/**
 * Audit Log Routes - ADMIN ONLY
 * Provides paginated, filterable audit log access
 */

// AUDIT LOG ADDITION
import { Router, Request, Response } from 'express';
import {
  queryAuditEntries,
  getAuditStats,
  getRecentKeyFailuresCount,
  exportAuditCSV,
} from '../middleware/auditLogger';

const router = Router();

/**
 * Admin-only guard middleware
 */
function requireAdmin(req: Request, res: Response, next: Function): void {
  const role = (req.user as any)?.role;
  if (role !== 'admin' && role !== 'superadmin') {
    res.status(403).json({ message: 'Admin access required' });
    return;
  }
  next();
}

// AUDIT LOG ADDITION - GET /admin/audit-logs
router.get('/audit-logs', requireAdmin, (req: Request, res: Response) => {
  try {
    const {
      page = '1',
      userId,
      action,
      dateFrom,
      dateTo,
      search,
      export: exportFormat,
    } = req.query;

    // Handle CSV export
    if (exportFormat === 'csv') {
      const csv = exportAuditCSV();
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=audit_logs.csv');
      res.send(csv);
      return;
    }

    const result = queryAuditEntries({
      page: parseInt(page as string, 10) || 1,
      limit: 50,
      userId: userId as string,
      action: action as string,
      dateFrom: dateFrom as string,
      dateTo: dateTo as string,
      search: search as string,
    });

    res.status(200).json(result);
  } catch (error) {
    console.error('Audit log query error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// AUDIT LOG ADDITION - GET /admin/audit-logs/stats
router.get('/audit-logs/stats', requireAdmin, (_req: Request, res: Response) => {
  try {
    const stats = getAuditStats();
    const recentKeyFailures = getRecentKeyFailuresCount();

    res.status(200).json({
      ...stats,
      recentKeyFailures,
    });
  } catch (error) {
    console.error('Audit stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
