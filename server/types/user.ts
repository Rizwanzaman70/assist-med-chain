/**
 * User Type Definitions with TOTP Support
 */

export interface User {
  id: string;
  email: string;
  username?: string;
  password_hash: string;
  role: 'user' | 'doctor' | 'admin' | 'superadmin';
  created_at: Date;
  updated_at: Date;
  
  // TOTP ADDITION
  /**
   * TOTP secret key (base32 encoded)
   * NEVER return this to the client after initial setup
   */
  totp_secret?: string | null;
  
  /**
   * Whether TOTP is enabled for this user
   */
  totp_enabled: boolean;
}

export interface UserSession {
  userId: string;
  email: string;
  role: string;

  // TOTP ADDITION
  /**
   * Whether the user has verified their TOTP code in this session
   */
  totp_verified?: boolean;

  /**
   * Temporary storage for TOTP secret during setup process
   * Cleared after successful verification
   */
  pending_totp_secret?: string;

  // KEY AUTH ADDITION
  /**
   * Whether the user has verified their 2-minute key in this session
   */
  keyVerified?: boolean;
}

/**
 * User data returned to client (excludes sensitive fields)
 */
export interface UserPublic {
  id: string;
  email: string;
  username?: string;
  role: string;
  created_at: Date;
  updated_at: Date;
  
  // TOTP ADDITION
  /**
   * Whether TOTP is enabled (but never include the secret)
   */
  totp_enabled: boolean;
}

/**
 * Database schema for users table
 * Add these fields to your existing users table:
 * 
 * SQL (PostgreSQL/MySQL):
 * ```sql
 * ALTER TABLE users 
 * ADD COLUMN totp_secret VARCHAR(255) NULL,
 * ADD COLUMN totp_enabled BOOLEAN DEFAULT FALSE;
 * ```
 * 
 * MongoDB:
 * ```javascript
 * db.users.updateMany({}, {
 *   $set: {
 *     totp_secret: null,
 *     totp_enabled: false
 *   }
 * });
 * ```
 * 
 * Prisma:
 * ```prisma
 * model User {
 *   // ... existing fields
 *   totp_secret  String?  @db.VarChar(255)
 *   totp_enabled Boolean  @default(false)
 * }
 * ```
 */
