/**
 * Admin Audit Logs Dashboard
 * Shows all user activity with filtering, stats, and CSV export
 * Uses client-side sample data (no backend required)
 */

// AUDIT LOG ADDITION
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Shield,
  Search,
  Download,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  LogIn,
  LogOut,
  Eye,
  Plus,
  Trash2,
  KeyRound,
  Users,
  AlertTriangle,
  Activity,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// AUDIT LOG ADDITION - Types
interface AuditLogEntry {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  resource: string;
  detail: string;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
}

// AUDIT LOG ADDITION - Action badge config
const actionConfig: Record<string, { color: string; icon: React.ElementType }> = {
  LOGIN: { color: 'bg-green-500/10 text-green-600 border-green-500/30', icon: LogIn },
  LOGOUT: { color: 'bg-gray-500/10 text-gray-500 border-gray-500/30', icon: LogOut },
  VIEW: { color: 'bg-blue-500/10 text-blue-600 border-blue-500/30', icon: Eye },
  CLICK: { color: 'bg-blue-500/10 text-blue-600 border-blue-500/30', icon: Eye },
  ADD: { color: 'bg-teal-500/10 text-teal-600 border-teal-500/30', icon: Plus },
  DELETE: { color: 'bg-red-500/10 text-red-600 border-red-500/30', icon: Trash2 },
  SEARCH: { color: 'bg-blue-500/10 text-blue-600 border-blue-500/30', icon: Search },
  KEY_VERIFIED: { color: 'bg-green-500/10 text-green-600 border-green-500/30', icon: KeyRound },
  KEY_FAILED: { color: 'bg-orange-500/10 text-orange-600 border-orange-500/30', icon: AlertTriangle },
};

// AUDIT LOG ADDITION - Sample audit log data
function generateSampleData(): AuditLogEntry[] {
  const now = Date.now();
  const users = [
    { id: '78420', name: 'Rizwan Zaman', role: 'admin' },
    { id: 'staff-002', name: 'Sarah Chen', role: 'doctor' },
    { id: 'staff-003', name: 'Mike Johnson', role: 'nurse' },
    { id: 'staff-004', name: 'Emily Davis', role: 'doctor' },
  ];
  const actions: Array<{ action: string; resource: string; detail: string }> = [
    { action: 'LOGIN', resource: 'session', detail: 'User logged in successfully' },
    { action: 'VIEW', resource: 'patient:a1b2c3d4', detail: 'Viewed Alice Johnson\'s record' },
    { action: 'VIEW', resource: 'patient:e5f6a7b8', detail: 'Viewed Marcus Lee\'s record' },
    { action: 'VIEW', resource: 'patient:c9d0e1f2', detail: 'Viewed Priya Patel\'s record' },
    { action: 'ADD', resource: 'patient', detail: 'Added new patient Sofia Ramirez' },
    { action: 'ADD', resource: 'patient', detail: 'Added new patient David Kim' },
    { action: 'DELETE', resource: 'patient:d4e5f6a7', detail: 'Deleted patient James O\'Brien' },
    { action: 'KEY_VERIFIED', resource: 'auth', detail: 'Key verification successful' },
    { action: 'KEY_FAILED', resource: 'auth', detail: 'Invalid key entered - attempt 1 of 5' },
    { action: 'KEY_FAILED', resource: 'auth', detail: 'Invalid key entered - attempt 2 of 5' },
    { action: 'LOGOUT', resource: 'session', detail: 'User logged out' },
    { action: 'SEARCH', resource: 'patients', detail: 'Searched for "diabetes"' },
    { action: 'VIEW', resource: 'patient:b8c9d0e1', detail: 'Viewed Elena Vasquez\'s record' },
    { action: 'VIEW', resource: 'patient:f6a7b8c9', detail: 'Viewed Sofia Ramirez\'s record' },
    { action: 'ADD', resource: 'patient', detail: 'Added new patient James Wilson' },
    { action: 'LOGIN', resource: 'session', detail: 'User logged in successfully' },
    { action: 'KEY_VERIFIED', resource: 'auth', detail: 'Key verification successful' },
    { action: 'VIEW', resource: 'patient:a1b2c3d4', detail: 'Viewed Alice Johnson\'s medications' },
    { action: 'SEARCH', resource: 'patients', detail: 'Searched for "hypertension"' },
    { action: 'VIEW', resource: 'patient:c9d0e1f2', detail: 'Viewed Priya Patel\'s lab results' },
    { action: 'LOGOUT', resource: 'session', detail: 'Session expired - auto logout' },
    { action: 'LOGIN', resource: 'session', detail: 'User logged in successfully' },
    { action: 'KEY_VERIFIED', resource: 'auth', detail: 'Key verification successful' },
    { action: 'VIEW', resource: 'patient:e5f6a7b8', detail: 'Viewed Marcus Lee\'s vitals' },
    { action: 'DELETE', resource: 'patient:old123', detail: 'Archived patient record old123' },
  ];

  const entries: AuditLogEntry[] = [];
  const ips = ['192.168.1.42', '192.168.1.105', '10.0.0.15', '192.168.1.78'];
  const agents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
  ];

  for (let i = 0; i < 25; i++) {
    const user = users[i % users.length];
    const actionData = actions[i % actions.length];
    const offset = i * 180000; // 3 minutes apart
    entries.push({
      id: `log-${i + 1}-${Math.random().toString(36).slice(2, 8)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: actionData.action,
      resource: actionData.resource,
      detail: actionData.detail,
      ipAddress: ips[i % ips.length],
      userAgent: agents[i % agents.length],
      timestamp: new Date(now - offset).toISOString(),
    });
  }

  return entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

// AUDIT LOG ADDITION
export default function AuditLogsPage() {
  const [allEntries, setAllEntries] = useState<AuditLogEntry[]>([]);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);

  const PAGE_SIZE = 10;

  // AUDIT LOG ADDITION - Generate data on mount
  useEffect(() => {
    setAllEntries(generateSampleData());
  }, []);

  // AUDIT LOG ADDITION - Filter entries
  const filtered = useMemo(() => {
    let result = allEntries;

    if (search) {
      const term = search.toLowerCase();
      result = result.filter(
        (e) =>
          e.userName.toLowerCase().includes(term) ||
          e.detail.toLowerCase().includes(term)
      );
    }

    if (actionFilter && actionFilter !== 'all') {
      result = result.filter((e) => e.action === actionFilter);
    }

    if (dateFrom) {
      const from = new Date(dateFrom);
      result = result.filter((e) => new Date(e.timestamp) >= from);
    }

    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      result = result.filter((e) => new Date(e.timestamp) <= to);
    }

    return result;
  }, [allEntries, search, actionFilter, dateFrom, dateTo]);

  // AUDIT LOG ADDITION - Paginate
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // AUDIT LOG ADDITION - Stats
  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayEntries = allEntries.filter((e) => new Date(e.timestamp) >= today);
    const logins = todayEntries.filter((e) => e.action === 'LOGIN');
    const uniqueUsers = new Set(todayEntries.map((e) => e.userId));
    const keyFailures = todayEntries.filter((e) => e.action === 'KEY_FAILED');

    const userCounts: Record<string, { count: number; name: string }> = {};
    for (const e of todayEntries) {
      if (!userCounts[e.userId]) userCounts[e.userId] = { count: 0, name: e.userName };
      userCounts[e.userId].count++;
    }
    let mostActive = 'N/A';
    let max = 0;
    for (const d of Object.values(userCounts)) {
      if (d.count > max) { max = d.count; mostActive = d.name; }
    }

    return {
      totalLoginsToday: logins.length,
      activeUsersNow: uniqueUsers.size,
      failedKeyAttemptsToday: keyFailures.length,
      mostActiveUserToday: mostActive,
    };
  }, [allEntries]);

  // AUDIT LOG ADDITION - Refresh
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setAllEntries(generateSampleData());
      setRefreshing(false);
    }, 500);
  }, []);

  // AUDIT LOG ADDITION - Export CSV
  const handleExport = useCallback(() => {
    const headers = ['ID', 'Timestamp', 'User', 'Role', 'Action', 'Detail', 'IP'];
    const rows = filtered.map((e) => [e.id, e.timestamp, e.userName, e.userRole, e.action, e.detail, e.ipAddress]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'audit_logs.csv';
    a.click();
    URL.revokeObjectURL(url);
  }, [filtered]);

  // AUDIT LOG ADDITION - Toggle row
  const toggleRow = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const formatTime = (ts: string) => new Date(ts).toLocaleString();

  return (
    <div className="min-h-screen bg-background">
      <div className="p-6 border-b space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold">Audit Logs</h1>
            <Badge variant="secondary">{filtered.length}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw className={`w-4 h-4 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-4 h-4 mr-1.5" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* AUDIT LOG ADDITION - Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <LogIn className="w-4 h-4 text-green-500" />
              <span className="text-xs text-muted-foreground">Logins Today</span>
            </div>
            <div className="text-2xl font-bold">{stats.totalLoginsToday}</div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-blue-500" />
              <span className="text-xs text-muted-foreground">Active Users</span>
            </div>
            <div className="text-2xl font-bold">{stats.activeUsersNow}</div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 text-orange-500" />
              <span className="text-xs text-muted-foreground">Failed Keys</span>
            </div>
            <div className="text-2xl font-bold">{stats.failedKeyAttemptsToday}</div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Activity className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Most Active</span>
            </div>
            <div className="text-lg font-bold truncate">{stats.mostActiveUserToday}</div>
          </Card>
        </div>

        {/* AUDIT LOG ADDITION - Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search user name or detail..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9"
            />
          </div>
          <Select value={actionFilter} onValueChange={(v) => { setActionFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Filter by action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="LOGIN">LOGIN</SelectItem>
              <SelectItem value="LOGOUT">LOGOUT</SelectItem>
              <SelectItem value="VIEW">VIEW</SelectItem>
              <SelectItem value="ADD">ADD</SelectItem>
              <SelectItem value="DELETE">DELETE</SelectItem>
              <SelectItem value="KEY_VERIFIED">KEY_VERIFIED</SelectItem>
              <SelectItem value="KEY_FAILED">KEY_FAILED</SelectItem>
            </SelectContent>
          </Select>
          <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className="w-[150px]" />
          <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className="w-[150px]" />
        </div>
      </div>

      {/* AUDIT LOG ADDITION - Table */}
      <div className="p-6">
        {paged.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            No audit logs found
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8"></TableHead>
                <TableHead>Time</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Detail</TableHead>
                <TableHead>IP Address</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paged.map((entry) => {
                const isExpanded = expandedRows.has(entry.id);
                const config = actionConfig[entry.action] || actionConfig.VIEW;
                const ActionIcon = config.icon;

                return (
                  <React.Fragment key={entry.id}>
                    <TableRow className="cursor-pointer hover:bg-muted/50" onClick={() => toggleRow(entry.id)}>
                      <TableCell>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                      </TableCell>
                      <TableCell className="text-xs font-mono whitespace-nowrap">{formatTime(entry.timestamp)}</TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{entry.userName}</div>
                        <div className="text-xs text-muted-foreground">{entry.userId}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{entry.userRole}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`gap-1 ${config.color}`}>
                          <ActionIcon className="w-3 h-3" />
                          {entry.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm max-w-xs truncate">{entry.detail}</TableCell>
                      <TableCell className="text-xs font-mono">{entry.ipAddress}</TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableCell colSpan={7} className="p-4">
                          <div className="space-y-2 text-sm">
                            <div><span className="font-semibold">Resource:</span> <span className="font-mono">{entry.resource}</span></div>
                            <div><span className="font-semibold">Detail:</span> {entry.detail}</div>
                            <div><span className="font-semibold">User Agent:</span> <span className="text-xs text-muted-foreground break-all">{entry.userAgent}</span></div>
                            <div><span className="font-semibold">Entry ID:</span> <span className="text-xs font-mono text-muted-foreground">{entry.id}</span></div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* AUDIT LOG ADDITION - Pagination */}
      {totalPages > 1 && (
        <div className="border-t p-4 flex items-center justify-between bg-muted/30">
          <span className="text-sm text-muted-foreground">
            Showing page {page} of {totalPages} ({filtered.length} total entries)
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
              Previous
            </Button>
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
