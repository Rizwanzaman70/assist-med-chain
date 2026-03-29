// Access Indicator Component
// Persistent header bar showing current session and access status

import React from 'react';
import { 
  Shield, 
  ShieldCheck, 
  ShieldAlert, 
  LogOut, 
  RefreshCw,
  Eye,
  EyeOff,
  User,
  Clock,
  KeyRound, // KEY AUTH ADDITION
  FileText, // AUDIT LOG ADDITION
} from 'lucide-react';
import { Link } from 'react-router-dom'; // AUDIT LOG ADDITION
import type { ZeroTrustSession, FilteredPatientContext } from '../types/accessControl';
import { ROLE_METADATA, CONTEXT_METADATA } from '../types/accessControl';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from './ui/tooltip';

interface AccessIndicatorProps {
  session: ZeroTrustSession;
  filteredData?: FilteredPatientContext | null;
  onChangeContext: () => void;
  onLogout: () => void;
  onShowAccessKey?: () => void; // KEY AUTH ADDITION
}

const badgeColorClasses: Record<string, string> = {
  blue: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
  green: 'bg-green-500/10 text-green-600 border-green-500/30',
  amber: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  purple: 'bg-purple-500/10 text-purple-600 border-purple-500/30',
  red: 'bg-red-500/10 text-red-600 border-red-500/30',
  slate: 'bg-slate-500/10 text-slate-600 border-slate-500/30',
};

export function AccessIndicator({
  session,
  filteredData,
  onChangeContext,
  onLogout,
  onShowAccessKey, // KEY AUTH ADDITION
}: AccessIndicatorProps) {
  const roleMetadata = ROLE_METADATA[session.role];
  const contextMetadata = session.activeContext 
    ? CONTEXT_METADATA[session.activeContext] 
    : null;

  const visibleFields = filteredData 
    ? filteredData.permissions.filter((p) => p.level !== 'denied').length 
    : 0;
  const totalFields = filteredData ? filteredData.permissions.length : 16;

  // Determine shield status
  const isSensitive = filteredData?.permissions.some((p) => 
    p.level === 'denied' && (
      p.field === 'mental_health_notes' || 
      p.field === 'psychiatric_medications'
    )
  );

  const shieldStatus = isSensitive ? 'sensitive' : 'normal';

  return (
    <div className="bg-card border-b sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          {/* Left: Shield and Role/Context */}
          <div className="flex items-center gap-3">
            {/* Shield Icon */}
            <div className={`
              p-2 rounded-lg
              ${shieldStatus === 'sensitive' 
                ? 'bg-amber-500/10' 
                : 'bg-green-500/10'
              }
            `}>
              {shieldStatus === 'sensitive' ? (
                <ShieldAlert className="w-5 h-5 text-amber-500" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-green-500" />
              )}
            </div>

            {/* Role and Context */}
            <div className="flex items-center gap-2 flex-wrap">
              <Badge 
                variant="outline" 
                className={`${badgeColorClasses[roleMetadata.badgeColor]} gap-1`}
              >
                <User className="w-3 h-3" />
                {roleMetadata.label}
              </Badge>

              {contextMetadata && (
                <>
                  <span className="text-muted-foreground">/</span>
                  <Badge variant="secondary" className="gap-1">
                    {contextMetadata.label}
                  </Badge>
                </>
              )}

              {/* Session Info */}
              <div className="hidden md:flex items-center gap-1 text-xs text-muted-foreground ml-2">
                <Clock className="w-3 h-3" />
                <span>{session.staffName}</span>
              </div>
            </div>
          </div>

          {/* Right: Access Summary and Actions */}
          <div className="flex items-center gap-3">
            {/* KEY AUTH ADDITION - My Access Key Button */}
            {onShowAccessKey && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onShowAccessKey}
                    className="gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">My Key</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  View your current access key
                </TooltipContent>
              </Tooltip>
            )}

            {/* AUDIT LOG ADDITION - Audit Logs Link (admin only) */}
            {(session.role === 'admin_staff' || session.role === 'admin') && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link to="/admin/audit-logs">
                    <Button variant="outline" size="sm" className="gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Audit Logs</span>
                    </Button>
                  </Link>
                </TooltipTrigger>
                <TooltipContent>
                  View admin audit logs
                </TooltipContent>
              </Tooltip>
            )}
            {/* Access Summary */}
            {filteredData && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50 text-xs">
                    <Eye className="w-3.5 h-3.5 text-green-500" />
                    <span className="font-medium text-foreground">
                      {visibleFields}
                    </span>
                    <span className="text-muted-foreground">
                      / {totalFields} fields
                    </span>
                    {filteredData.partialFields.length > 0 && (
                      <>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-amber-500">
                          {filteredData.partialFields.length} partial
                        </span>
                      </>
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <div className="text-xs space-y-1">
                    <p className="font-semibold">Field Access Summary</p>
                    <p className="text-muted-foreground">
                      {visibleFields - filteredData.partialFields.length} full access
                    </p>
                    <p className="text-amber-500">
                      {filteredData.partialFields.length} partial access
                    </p>
                    <p className="text-red-500">
                      {filteredData.redactedFields.length} restricted
                    </p>
                  </div>
                </TooltipContent>
              </Tooltip>
            )}

            {/* Change Context Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onChangeContext}
                  className="gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Change Context</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Change the clinical context for this session
              </TooltipContent>
            </Tooltip>

            {/* End Session Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLogout}
                  className="gap-1.5 text-muted-foreground hover:text-destructive"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">End Session</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                End this access session
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Sensitive Access Warning */}
        {shieldStatus === 'sensitive' && (
          <div className="mt-2 p-2 rounded-md bg-amber-500/10 border border-amber-500/20 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            <span className="text-xs text-amber-500/80">
              Some sensitive fields (mental health, psychiatric medications) are restricted based on your access level
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Compact version of the access indicator for use in smaller spaces
 */
export function AccessIndicatorCompact({
  session,
  filteredData,
  onLogout,
}: {
  session: ZeroTrustSession;
  filteredData?: FilteredPatientContext | null;
  onLogout: () => void;
}) {
  const roleMetadata = ROLE_METADATA[session.role];

  return (
    <div className="flex items-center gap-2">
      <Badge 
        variant="outline" 
        className={`${badgeColorClasses[roleMetadata.badgeColor]} gap-1`}
      >
        <Shield className="w-3 h-3" />
        {roleMetadata.label}
      </Badge>

      {filteredData && (
        <span className="text-xs text-muted-foreground">
          {filteredData.permissions.filter((p) => p.level !== 'denied').length}/{filteredData.permissions.length}
        </span>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={onLogout}
        className="h-7 px-2"
      >
        <LogOut className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}

/**
 * Access level indicator dot for individual fields
 */
export function AccessLevelDot({ 
  level 
}: { 
  level: 'full' | 'partial' | 'denied' 
}) {
  if (level === 'full') {
    return (
      <div className="w-2 h-2 rounded-full bg-green-500" title="Full access" />
    );
  }
  if (level === 'partial') {
    return (
      <div 
        className="w-2 h-2 rounded-full bg-amber-500" 
        title="Partial access - some details may be redacted"
      />
    );
  }
  return (
    <div 
      className="w-2 h-2 rounded-full bg-slate-400" 
      title="Access denied"
    />
  );
}
