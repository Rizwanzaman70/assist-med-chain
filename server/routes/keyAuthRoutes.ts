/**
 * Key Auth Routes
 * Handles key verification and key retrieval
 */

import { Router, Request, Response } from 'express';
import { generateKeyForUser, verifyKeyForUser, getKeyInfo } from '../utils/keyGenerator';

const router = Router();

// KEY AUTH ADDITION - Rate limiting map for key verification attempts
const keyVerificationAttempts = new Map<string, { count: number; resetTime: number }>();

const KEY_RATE_LIMIT = 5;
const KEY_RATE_LIMIT_WINDOW = 120_000; // 2 minutes

/**
 * Check rate limit per user per 2-minute window
 */
function checkKeyRateLimit(userId: string): boolean {
  const now = Date.now();
  const userAttempts = keyVerificationAttempts.get(userId);

  if (!userAttempts || now > userAttempts.resetTime) {
    keyVerificationAttempts.set(userId, {
      count: 1,
      resetTime: now + KEY_RATE_LIMIT_WINDOW,
    });
    return true;
  }

  if (userAttempts.count >= KEY_RATE_LIMIT) {
    return false;
  }

  userAttempts.count++;
  return true;
}

/**
 * POST /auth/verify-key
 * Verify the 6-digit key for the logged-in user
 */
router.post('/verify-key', (req: Request, res: Response) => {
  try {
    // Must be logged in first
    if (!req.user || !req.user.id) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    const userId = req.user.id;
    const { key } = req.body;

    // Validate input format
    if (!key || typeof key !== 'string' || !/^\d{6}$/.test(key)) {
      res.status(400).json({ message: 'Invalid key format. Must be 6 digits.' });
      return;
    }

    // Rate limit check
    if (!checkKeyRateLimit(userId)) {
      res.status(429).json({
        message: 'Too many attempts. Please wait for the next key refresh.',
      });
      return;
    }

    // Verify the key
    const isValid = verifyKeyForUser(userId, key);

    if (!isValid) {
      // KEY AUTH ADDITION - Log failed attempt for audit
      console.warn(`[KEY AUTH] Failed verification for user ${userId}`);

      res.status(401).json({
        message: 'Invalid or expired key. Keys refresh every 2 minutes.',
      });
      return;
    }

    // Key is valid - mark session
    if (req.session) {
      req.session.keyVerified = true;
    }

    res.status(200).json({
      success: true,
      message: 'Key verified successfully',
    });
  } catch (error) {
    console.error('Key verification error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

/**
 * GET /auth/get-key
 * Returns the current valid key for the logged-in user
 * Only accessible to authenticated users
 */
router.get('/get-key', (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    const keyInfo = getKeyInfo(req.user.id);

    res.status(200).json({
      key: keyInfo.key,
      expiresIn: keyInfo.expiresIn,
    });
  } catch (error) {
    console.error('Get key error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
