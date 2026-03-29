// Audit Log Viewer Component
// Read-only audit log table for security review

import React, { useState, useMemo } from 'react';
import { 
  Download, 
  Filter, 
  AlertTriangle, 
  Search, 
  ChevronDown,
  ChevronUp,
  FileText
} from 'lucide-react';
import type { AuditLogEntry, ClinicalRole } from '../types/accessControl';
import { ROLE_METADATA } from '../types/accessControl';
import { 
  getAuditLog, 
  getFlaggedEntries, 
  downloadAuditLogCSV,
  getAuditStats 
} from '../utils/auditLog';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Card } from './ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from './ui/collapsible';

interface AuditLogViewerProps {
  onClose?: () => void;
}

const roleBadgeColors: Record<string, string> = {
  er_doctor: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
  triage_nurse: 'bg-green-500/10 text-green-600 border-green-500/30',
  physiotherapist: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  psychiatrist: 'bg-purple-500/10 text-purple-600 border-purple-500/30',
  admin_staff: 'bg-red-500/10 text-red-600 border-red-500/30',
  surgeon: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
  gp: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
};

export function AuditLogViewer({ onClose }: AuditLogViewerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showFlaggedOnly, setShowFlaggedOnly] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<ClinicalRole[]>([]);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [refreshKey, setRefreshKey] = useState(0);

  // Get audit data
  const allEntries = useMemo(() => {
    return showFlaggedOnly 
      ? getFlaggedEntries() 
      : getAuditLog();
  }, [showFlaggedOnly, refreshKey]);

  const stats = useMemo(() => getAuditStats(), [refreshKey]);

  // Filter entries
  const filteredEntries = useMemo(() => {
    let entries = allEntries;

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      entries = entries.filter((entry) =>
        entry.staffName.toLowerCase().includes(term) ||
        entry.staffId.toLowerCase().includes(term) ||
        entry.patientId.toLowerCase().includes(term) ||
        entry.role.toLowerCase().includes(term) ||
        entry.context.toLowerCase().includes(term)
      );
    }

    // Role filter
    if (selectedRoles.length > 0) {
      entries = entries.filter((entry) => selectedRoles.includes(entry.role));
    }

    return entries;
  }, [allEntries, searchTerm, selectedRoles]);

  const toggleRowExpansion = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleRefresh = () => {
    setRefreshKey((k) => k + 1);
  };

  const handleExport = () => {
    downloadAuditLogCSV(filteredEntries);
  };

  const allRoles = Object.keys(roleBadgeColors) as ClinicalRole[];

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="p-4 border-b space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold">Audit Log</h2>
            <Badge variant="secondary">{filteredEntries.length}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="p-3">
            <div className="text-2xl font-bold">{stats.totalEntries}</div>
            <div className="text-xs text-muted-foreground">Total Entries</div>
          </Card>
          <Card className="p-3">
            <div className="text-2xl font-bold text-amber-500">{stats.flaggedEntries}</div>
            <div className="text-xs text-muted-foreground">Flagged</div>
          </Card>
          <Card className="p-3">
            <div className="text-2xl font-bold text-red-500">{stats.recentFlaggedCount}</div>
            <div className="text-xs text-muted-foreground">Flagged (24h)</div>
          </Card>
          <Card className="p-3">
            <div className="text-2xl font-bold">{Object.keys(stats.entriesByRole).length}</div>
            <div className="text-xs text-muted-foreground">Roles Active</div>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search staff, patient, role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          <Button
            variant={showFlaggedOnly ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowFlaggedOnly(!showFlaggedOnly)}
            className="gap-1.5"
          >
            <AlertTriangle className="w-4 h-4" />
            Flagged Only
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Filter className="w-4 h-4" />
                Filter by Role
                {selectedRoles.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {selectedRoles.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {allRoles.map((role) => (
                <DropdownMenuCheckboxItem
                  key={role}
                  checked={selectedRoles.includes(role)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedRoles([...selectedRoles, role]);
                    } else {
                      setSelectedRoles(selectedRoles.filter((r) => r !== role));
                    }
                  }}
                >
                  {ROLE_METADATA[role]?.label || role}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {selectedRoles.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedRoles([])}
            >
              Clear Filters
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        {filteredEntries.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No audit entries found</p>
              {searchTerm && (
                <p className="text-sm">Try adjusting your search or filters</p>
              )}
            </div>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8"></TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>Staff</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Context</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead className="text-center">Granted</TableHead>
                <TableHead className="text-center">Blocked</TableHead>
                <TableHead className="text-center">Flagged</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEntries.map((entry) => {
                const isExpanded = expandedRows.has(entry.id);
                const hasPartialAccess = entry.fieldsGranted.some((f) => 
                  typeof f === 'string' && f.includes('(partial)')
                );

                return (
                  <React.Fragment key={entry.id}>
                    <TableRow 
                      className={`
                        cursor-pointer
                        ${entry.flagged ? 'bg-red-500/5' : hasPartialAccess ? 'bg-amber-500/5' : ''}
                      `}
                      onClick={() => toggleRowExpansion(entry.id)}
                    >
                      <TableCell>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        )}
                      </TableCell>
                      <TableCell className="text-xs font-mono">
                        {new Date(entry.timestamp).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div className="font-medium">{entry.staffName}</div>
                          <div className="text-xs text-muted-foreground">{entry.staffId}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={roleBadgeColors[entry.role] || ''}
                        >
                          {ROLE_METADATA[entry.role]?.label || entry.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm capitalize">
                        {entry.context.replace(/_/g, ' ')}
                      </TableCell>
                      <TableCell className="text-sm font-mono">
                        {entry.patientId}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">
                          {entry.fieldsGranted.length}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline">
                          {entry.fieldsBlocked.length}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {entry.flagged ? (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Yes
                          </Badge>
                        ) : (
                          <Badge variant="outline">No</Badge>
                        )}
                      </TableCell>
                    </TableRow>

                    {/* Expanded Details */}
                    {isExpanded && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableCell colSpan={9} className="p-4">
                          <div className="space-y-4 text-sm">
                            {/* Access Details */}
                            <div className="grid md:grid-cols-2 gap-4">
                              <div>
                                <h4 className="font-semibold mb-2 flex items-center gap-2">
                                  <span className="w-3 h-3 rounded-full bg-green-500" />
                                  Fields Granted ({entry.fieldsGranted.length})
                                </h4>
                                <div className="flex flex-wrap gap-1">
                                  {entry.fieldsGranted.map((field) => (
                                    <Badge 
                                      key={typeof field === 'string' ? field : field} 
                                      variant="secondary"
                                      className="text-[10px]"
                                    >
                                      {typeof field === 'string' 
                                        ? field.replace(/\s*\(partial\)/, '') 
                                        : field
                                      }
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <h4 className="font-semibold mb-2 flex items-center gap-2">
                                  <span className="w-3 h-3 rounded-full bg-red-500" />
                                  Fields Blocked ({entry.fieldsBlocked.length})
                                </h4>
                                <div className="flex flex-wrap gap-1">
                                  {entry.fieldsBlocked.map((field) => (
                                    <Badge 
                                      key={typeof field === 'string' ? field : field} 
                                      variant="outline"
                                      className="text-[10px]"
                                    >
                                      {typeof field === 'string' ? field : field}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Flag Reason */}
                            {entry.flagged && entry.flagReason && (
                              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
                                <div className="flex items-start gap-2">
                                  <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5" />
                                  <div>
                                    <h4 className="font-semibold text-amber-500">Flag Reason</h4>
                                    <p className="text-amber-500/80 mt-1">{entry.flagReason}</p>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Justification */}
                            {entry.justification && (
                              <div>
                                <h4 className="font-semibold mb-1">Justification</h4>
                                <p className="text-muted-foreground">{entry.justification}</p>
                              </div>
                            )}

                            {/* Entry ID */}
                            <div className="text-xs text-muted-foreground">
                              Entry ID: {entry.id}
                            </div>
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
    </div>
  );
}
