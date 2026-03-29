/**
 * TOTP (Time-Based One-Time Password) Routes
 * Handles TOTP setup, verification, and management
 * 
 * Dependencies required:
 * - npm install speakeasy qrcode
 * - npm install --save-dev @types/speakeasy @types/qrcode
 */

import { Router, Request, Response } from 'express';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';

const router = Router();

// Rate limiting map for TOTP verification attempts
const verificationAttempts = new Map<string, { count: number; resetTime: number }>();

// Rate limit: 5 attempts per minute per user
const RATE_LIMIT = 5;
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute in milliseconds

/**
 * Helper function to check rate limiting
 */
function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const userAttempts = verificationAttempts.get(userId);

  if (!userAttempts || now > userAttempts.resetTime) {
    // Reset or initialize
    verificationAttempts.set(userId, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW,
    });
    return true;
  }

  if (userAttempts.count >= RATE_LIMIT) {
    return false;
  }

  userAttempts.count++;
  return true;
}

/**
 * POST /auth/totp/setup
 * Generates a new TOTP secret for the logged-in user
 * Returns a QR code image (base64) for Google Authenticator
 */
router.post('/setup', async (req: Request, res: Response) => {
  try {
    // Check if user is authenticated
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    const userId = req.user.id;
    const userEmail = req.user.email || `user-${userId}`;

    // Generate a new TOTP secret
    const secret = speakeasy.generateSecret({
      name: `MedChain (${userEmail})`,
      issuer: 'MedChain',
      length: 32,
    });

    // TODO: Save the secret to the database
    // Example (adjust based on your database):
    // await db.users.update(userId, {
    //   totp_secret: secret.base32,
    //   totp_enabled: false, // Will be enabled after verification
    // });

    // For now, store in session temporarily
    if (req.session) {
      req.session.pending_totp_secret = secret.base32;
    }

    // Generate QR code
    const qrCodeDataURL = await QRCode.toDataURL(secret.otpauth_url || '');

    res.status(200).json({
      success: true,
      message: 'TOTP secret generated',
      qrCode: qrCodeDataURL,
      secret: secret.base32, // Only return during setup, never after
      // Manual entry key for users who can't scan QR code
      manualEntryKey: secret.base32,
    });
  } catch (error) {
    console.error('TOTP setup error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate TOTP secret',
    });
  }
});

/**
 * POST /auth/totp/verify
 * Verifies the TOTP token against the user's saved secret
 * Body: { token: "123456" }
 */
router.post('/verify', async (req: Request, res: Response) => {
  try {
    // Check if user is authenticated
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    const userId = req.user.id;
    const { token } = req.body;

    // Validate input
    if (!token || !/^\d{6}$/.test(token)) {
      res.status(400).json({
        success: false,
        message: 'Invalid token format. Must be 6 digits.',
      });
      return;
    }

    // Check rate limiting
    if (!checkRateLimit(userId)) {
      res.status(429).json({
        success: false,
        message: 'Too many attempts. Please try again in 1 minute.',
      });
      return;
    }

    // Get user's TOTP secret from database or session
    let totpSecret = req.user.totp_secret;
    
    // If no secret in user record, check session (for initial setup)
    if (!totpSecret && req.session?.pending_totp_secret) {
      totpSecret = req.session.pending_totp_secret;
    }

    if (!totpSecret) {
      res.status(400).json({
        success: false,
        message: 'TOTP not set up for this user',
      });
      return;
    }

    // Verify the token
    const verified = speakeasy.totp.verify({
      secret: totpSecret,
      encoding: 'base32',
      token: token,
      window: 1, // Allow 1 step time window tolerance (±30 seconds)
    });

    if (!verified) {
      res.status(401).json({
        success: false,
        message: 'Invalid or expired code',
      });
      return;
    }

    // Token is valid
    // If this is initial setup, enable TOTP for the user
    if (req.session?.pending_totp_secret) {
      // TODO: Update database to enable TOTP
      // await db.users.update(userId, {
      //   totp_secret: req.session.pending_totp_secret,
      //   totp_enabled: true,
      // });
      
      delete req.session.pending_totp_secret;
    }

    // Mark session as TOTP verified
    if (req.session) {
      req.session.totp_verified = true;
    }

    res.status(200).json({
      success: true,
      message: 'TOTP verified successfully',
    });
  } catch (error) {
    console.error('TOTP verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify TOTP',
    });
  }
});

/**
 * POST /auth/totp/disable
 * Removes the TOTP secret from the user's record
 * Requires authentication and either admin role or self-service
 */
router.post('/disable', async (req: Request, res: Response) => {
  try {
    // Check if user is authenticated
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    const userId = req.user.id;
    const { targetUserId, confirmPassword } = req.body;

    // Determine which user to disable TOTP for
    const userToDisable = targetUserId || userId;

    // Check permissions
    const isAdmin = req.user.role === 'admin' || req.user.role === 'superadmin';
    const isSelf = userToDisable === userId;

    if (!isAdmin && !isSelf) {
      res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
      });
      return;
    }

    // For self-service, require password confirmation
    if (isSelf && !confirmPassword) {
      res.status(400).json({
        success: false,
        message: 'Password confirmation required',
      });
      return;
    }

    // TODO: Verify password if provided
    // if (confirmPassword) {
    //   const isValidPassword = await verifyPassword(userId, confirmPassword);
    //   if (!isValidPassword) {
    //     return res.status(401).json({
    //       success: false,
    //       message: 'Invalid password',
    //     });
    //   }
    // }

    // TODO: Update database to disable TOTP
    // await db.users.update(userToDisable, {
    //   totp_secret: null,
    //   totp_enabled: false,
    // });

    // Clear TOTP verification from session
    if (req.session) {
      req.session.totp_verified = false;
    }

    res.status(200).json({
      success: true,
      message: 'TOTP disabled successfully',
    });
  } catch (error) {
    console.error('TOTP disable error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to disable TOTP',
    });
  }
});

/**
 * GET /auth/totp/status
 * Returns the current TOTP status for the logged-in user
 */
router.get('/status', (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    res.status(200).json({
      success: true,
      totp_enabled: req.user.totp_enabled || false,
      totp_verified: req.session?.totp_verified || false,
    });
  } catch (error) {
    console.error('TOTP status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get TOTP status',
    });
  }
});

export default router;
