/**
 * TOTP (Time-Based One-Time Password) Middleware
 * Verifies that users with TOTP enabled have completed the TOTP verification step
 */

import { Request, Response, NextFunction } from 'express';

// Extend Express Request type to include session and user
declare global {
  namespace Express {
    interface Request {
      session?: {
        userId?: string;
        totp_verified?: boolean;
        [key: string]: any;
      };
      user?: {
        id: string;
        email: string;
        totp_enabled?: boolean;
        totp_secret?: string;
        [key: string]: any;
      };
    }
  }
}

/**
 * Middleware to check if TOTP verification is required and completed
 * 
 * Usage:
 * - Apply to routes that require TOTP verification
 * - Checks if user has TOTP enabled
 * - If enabled, verifies that the session has totp_verified = true
 * - If not verified, returns 401 with "TOTP required" message
 */
export function requireTOTP(req: Request, res: Response, next: NextFunction): void {
  try {
    // Check if user is authenticated
    if (!req.user || !req.session) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    // Check if user has TOTP enabled
    if (req.user.totp_enabled) {
      // Check if TOTP has been verified in this session
      if (!req.session.totp_verified) {
        res.status(401).json({
          success: false,
          message: 'TOTP required',
          requiresTOTP: true,
        });
        return;
      }
    }

    // User either doesn't have TOTP enabled or has verified it
    next();
  } catch (error) {
    console.error('TOTP middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

/**
 * Optional middleware to check TOTP status without blocking
 * Adds totp_required flag to response but doesn't block the request
 */
export function checkTOTPStatus(req: Request, res: Response, next: NextFunction): void {
  try {
    if (req.user && req.user.totp_enabled && !req.session?.totp_verified) {
      // Add flag to indicate TOTP is required but don't block
      res.locals.totp_required = true;
    }
    next();
  } catch (error) {
    console.error('TOTP status check error:', error);
    next();
  }
}

/**
 * Middleware to clear TOTP verification on logout
 */
export function clearTOTPVerification(req: Request, res: Response, next: NextFunction): void {
  if (req.session) {
    req.session.totp_verified = false;
  }
  next();
}
