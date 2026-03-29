/**
 * Key Generator - Time-Based Authentication Keys
 * Generates a fresh 6-digit numeric key every 2 minutes per user
 * Uses HMAC-SHA256 with server-side SECRET_KEY
 */

import crypto from 'crypto';

// KEY AUTH ADDITION - Get secret from environment
const SECRET_KEY = process.env.KEY_AUTH_SECRET || 'default-dev-secret-change-in-production';
const WINDOW_MS = 120_000; // 2 minutes
const GRACE_WINDOWS = 1; // Check previous window for slow typers (~30s grace)

/**
 * Get the current 2-minute time window
 */
function getTimeWindow(timestamp?: number): number {
  return Math.floor((timestamp ?? Date.now()) / WINDOW_MS);
}

/**
 * Generate a deterministic 6-digit key for a user at a given time window
 * Uses HMAC-SHA256(secret, userId + timeWindow) and takes last 6 digits
 */
function generateKeyForWindow(userId: string, window: number): string {
  const data = `${userId}:${window}`;
  const hmac = crypto.createHmac('sha256', SECRET_KEY);
  hmac.update(data);
  const hash = hmac.digest('hex');

  // Convert part of hex to number and take last 6 digits
  const numericValue = parseInt(hash.slice(-8), 16); // last 8 hex chars
  const key = String(numericValue % 1_000_000).padStart(6, '0');
  return key;
}

/**
 * Generate the current valid key for a user
 */
export function generateKeyForUser(userId: string): string {
  const window = getTimeWindow();
  return generateKeyForWindow(userId, window);
}

/**
 * Verify a key for a user, checking current and previous window
 * Previous window check provides a ~30s grace period for slow typers
 */
export function verifyKeyForUser(userId: string, inputKey: string): boolean {
  if (!/^\d{6}$/.test(inputKey)) {
    return false;
  }

  const currentWindow = getTimeWindow();

  // Check current window
  const currentKey = generateKeyForWindow(userId, currentWindow);
  if (inputKey === currentKey) {
    return true;
  }

  // Check previous window (grace period)
  for (let i = 1; i <= GRACE_WINDOWS; i++) {
    const prevKey = generateKeyForWindow(userId, currentWindow - i);
    if (inputKey === prevKey) {
      return true;
    }
  }

  return false;
}

/**
 * Get seconds remaining until the current key expires
 */
export function getSecondsRemaining(): number {
  const now = Date.now();
  const windowStart = getTimeWindow(now) * WINDOW_MS;
  const windowEnd = windowStart + WINDOW_MS;
  return Math.max(0, Math.ceil((windowEnd - now) / 1000));
}

/**
 * Get the current key and its time info
 */
export function getKeyInfo(userId: string): { key: string; expiresIn: number } {
  return {
    key: generateKeyForUser(userId),
    expiresIn: getSecondsRemaining(),
  };
}
