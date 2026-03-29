// Zero Trust Session Hook
// Manages the current staff session with React state (not localStorage for security)

import { useState, useCallback, useEffect } from 'react';
import type { ZeroTrustSession, ClinicalRole, ClinicalContext } from '../types/accessControl';

/**
 * Hook for managing Zero Trust session state
 * Note: Session is stored in React state only - not persisted to localStorage for security
 */
export function useZeroTrustSession() {
  const [session, setSession] = useState<ZeroTrustSession | null>(null);

  // Update last activity timestamp periodically
  useEffect(() => {
    if (!session) return;

    const interval = setInterval(() => {
      setSession((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          lastActivity: new Date().toISOString(),
        };
      });
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [session]);

  /**
   * Login with staff credentials
   */
  const login = useCallback((staffId: string, staffName: string, role: ClinicalRole) => {
    const now = new Date().toISOString();
    const newSession: ZeroTrustSession = {
      staffId,
      staffName,
      role,
      activeContext: null, // Context must be set separately
      authenticated: true,
      sessionStart: now,
      lastActivity: now,
    };
    setSession(newSession);
  }, []);

  /**
   * Logout and end session
   */
  const logout = useCallback(() => {
    setSession(null);
  }, []);

  /**
   * Set the clinical context for the current session
   */
  const setContext = useCallback((context: ClinicalContext | null) => {
    setSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        activeContext: context,
        lastActivity: new Date().toISOString(),
      };
    });
  }, []);

  /**
   * Check if user is authenticated (logged in)
   */
  const isAuthenticated = session?.authenticated ?? false;

  /**
   * Get current role
   */
  const currentRole = session?.role ?? null;

  /**
   * Get current context
   */
  const currentContext = session?.activeContext ?? null;

  /**
   * Check if session has an active context set
   */
  const hasActiveContext = session?.activeContext !== null;

  /**
   * Get session duration in minutes
   */
  const getSessionDuration = useCallback((): number | null => {
    if (!session) return null;
    const start = new Date(session.sessionStart).getTime();
    const now = Date.now();
    return Math.floor((now - start) / 60000);
  }, [session]);

  /**
   * Get time since last activity in minutes
   */
  const getTimeSinceLastActivity = useCallback((): number | null => {
    if (!session) return null;
    const lastActivity = new Date(session.lastActivity).getTime();
    const now = Date.now();
    return Math.floor((now - lastActivity) / 60000);
  }, [session]);

  /**
   * Reset context (return to context selection)
   */
  const resetContext = useCallback(() => {
    setContext(null);
  }, [setContext]);

  return {
    session,
    login,
    logout,
    setContext,
    isAuthenticated,
    currentRole,
    currentContext,
    hasActiveContext,
    getSessionDuration,
    getTimeSinceLastActivity,
    resetContext,
  };
}

export type UseZeroTrustSessionReturn = ReturnType<typeof useZeroTrustSession>;
