/**
 * Key Auth Middleware
 * Checks that the user has completed key verification in their session
 */

import { Request, Response, NextFunction } from 'express';

// KEY AUTH ADDITION - Extend session type for keyVerified
declare module 'express' {
  interface Request {
    session?: {
      userId?: string;
      keyVerified?: boolean;
      [key: string]: any;
    };
    user?: {
      id: string;
      [key: string]: any;
    };
  }
}

/**
 * Middleware to require key authentication
 * Apply to all protected routes (dashboard, patient data, etc.)
 */
export function requireKeyAuth(req: Request, res: Response, next: NextFunction): void {
  try {
    if (!req.session) {
      res.status(401).json({
        message: 'Authentication required',
      });
      return;
    }

    if (!req.session.keyVerified) {
      res.status(401).json({
        message: 'Key authentication required',
      });
      return;
    }

    next();
  } catch (error) {
    console.error('Key auth middleware error:', error);
    res.status(500).json({
      message: 'Internal server error',
    });
  }
}

/**
 * Clear key verification on logout
 */
export function clearKeyVerification(req: Request, res: Response, next: NextFunction): void {
  if (req.session) {
    req.session.keyVerified = false;
  }
  next();
}
