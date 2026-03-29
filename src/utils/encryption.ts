/**
 * Advanced Encryption Utilities for Patient and User Data
 * 
 * Features:
 * - Elliptic Curve Cryptography (ECDH for key exchange, ECDSA for signatures)
 * - AES-256-GCM for symmetric encryption
 * - PBKDF2 for key derivation
 * - Secure random generation
 * - Data integrity verification
 * 
 * Security Standards:
 * - NIST P-256 (secp256r1) elliptic curve
 * - AES-256-GCM authenticated encryption
 * - PBKDF2 with 100,000 iterations
 * - HMAC-SHA-256 for integrity
 */

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

export interface EncryptedData {
  ciphertext: string;        // Base64 encoded encrypted data
  iv: string;                // Base64 encoded initialization vector
  authTag: string;           // Base64 encoded authentication tag
  salt?: string;             // Base64 encoded salt (for password-based encryption)
  algorithm: string;         // Encryption algorithm used
  timestamp: number;         // Encryption timestamp
}

export interface KeyPair {
  publicKey: string;         // Base64 encoded public key
  privateKey: string;        // Base64 encoded private key (keep secure!)
}

export interface EncryptionMetadata {
  encryptedBy: string;       // User/system that encrypted the data
  encryptedAt: number;       // Timestamp
  dataType: string;          // Type of data (e.g., 'patient', 'user', 'medical-record')
  version: string;           // Encryption version for future compatibility
}

// ============================================================================
// ELLIPTIC CURVE CRYPTOGRAPHY (ECC)
// ============================================================================

export class ECCEncryption {
  private static readonly CURVE = 'P-256'; // NIST P-256 curve
  private static readonly KEY_USAGES_SIGN: KeyUsage[] = ['sign', 'verify'];
  private static readonly KEY_USAGES_DERIVE: KeyUsage[] = ['deriveKey', 'deriveBits'];

  /**
   * Generate an ECC key pair for encryption/signing
   */
  static async generateKeyPair(usage: 'sign' | 'derive' = 'derive'): Promise<KeyPair> {
    try {
      const keyUsages = usage === 'sign' ? this.KEY_USAGES_SIGN : this.KEY_USAGES_DERIVE;
      
      const keyPair = await crypto.subtle.generateKey(
        {
          name: usage === 'sign' ? 'ECDSA' : 'ECDH',
          namedCurve: this.CURVE,
        },
        true, // extractable
        keyUsages
      );

      const publicKey = await crypto.subtle.exportKey('spki', keyPair.publicKey);
      const privateKey = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

      return {
        publicKey: this.arrayBufferToBase64(publicKey),
        privateKey: this.arrayBufferToBase64(privateKey),
      };
    } catch (error) {
      throw new Error(`Failed to generate ECC key pair: ${error}`);
    }
  }

  /**
   * Derive a shared secret using ECDH (Elliptic Curve Diffie-Hellman)
   */
  static async deriveSharedSecret(
    privateKeyBase64: string,
    publicKeyBase64: string
  ): Promise<CryptoKey> {
    try {
      const privateKey = await crypto.subtle.importKey(
        'pkcs8',
        this.base64ToArrayBuffer(privateKeyBase64),
        { name: 'ECDH', namedCurve: this.CURVE },
        false,
        ['deriveKey']
      );

      const publicKey = await crypto.subtle.importKey(
        'spki',
        this.base64ToArrayBuffer(publicKeyBase64),
        { name: 'ECDH', namedCurve: this.CURVE },
        false,
        []
      );

      return await crypto.subtle.deriveKey(
        { name: 'ECDH', public: publicKey },
        privateKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
    } catch (error) {
      throw new Error(`Failed to derive shared secret: ${error}`);
    }
  }

  /**
   * Sign data using ECDSA
   */
  static async sign(data: string, privateKeyBase64: string): Promise<string> {
    try {
      const privateKey = await crypto.subtle.importKey(
        'pkcs8',
        this.base64ToArrayBuffer(privateKeyBase64),
        { name: 'ECDSA', namedCurve: this.CURVE },
        false,
        ['sign']
      );

      const signature = await crypto.subtle.sign(
        { name: 'ECDSA', hash: 'SHA-256' },
        privateKey,
        new TextEncoder().encode(data)
      );

      return this.arrayBufferToBase64(signature);
    } catch (error) {
      throw new Error(`Failed to sign data: ${error}`);
    }
  }

  /**
   * Verify signature using ECDSA
   */
  static async verify(
    data: string,
    signatureBase64: string,
    publicKeyBase64: string
  ): Promise<boolean> {
    try {
      const publicKey = await crypto.subtle.importKey(
        'spki',
        this.base64ToArrayBuffer(publicKeyBase64),
        { name: 'ECDSA', namedCurve: this.CURVE },
        false,
        ['verify']
      );

      return await crypto.subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' },
        publicKey,
        this.base64ToArrayBuffer(signatureBase64),
        new TextEncoder().encode(data)
      );
    } catch (error) {
      throw new Error(`Failed to verify signature: ${error}`);
    }
  }

  // Helper methods
  private static arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private static base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}

// ============================================================================
// AES-256-GCM SYMMETRIC ENCRYPTION
// ============================================================================

export class AESEncryption {
  private static readonly ALGORITHM = 'AES-GCM';
  private static readonly KEY_LENGTH = 256;
  private static readonly IV_LENGTH = 12; // 96 bits recommended for GCM
  private static readonly TAG_LENGTH = 128; // 128 bits authentication tag

  /**
   * Generate a random AES-256 key
   */
  static async generateKey(): Promise<CryptoKey> {
    return await crypto.subtle.generateKey(
      { name: this.ALGORITHM, length: this.KEY_LENGTH },
      true,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypt data using AES-256-GCM
   */
  static async encrypt(
    data: string,
    key: CryptoKey,
    metadata?: EncryptionMetadata
  ): Promise<EncryptedData> {
    try {
      const iv = crypto.getRandomValues(new Uint8Array(this.IV_LENGTH));
      const encodedData = new TextEncoder().encode(data);

      // Add metadata as additional authenticated data (AAD) if provided
      const additionalData = metadata ? new TextEncoder().encode(JSON.stringify(metadata)) : undefined;

      const encryptedBuffer = await crypto.subtle.encrypt(
        {
          name: this.ALGORITHM,
          iv: iv,
          additionalData: additionalData,
          tagLength: this.TAG_LENGTH,
        },
        key,
        encodedData
      );

      // Split ciphertext and auth tag
      const encryptedArray = new Uint8Array(encryptedBuffer);
      const ciphertext = encryptedArray.slice(0, -16); // Last 16 bytes is auth tag
      const authTag = encryptedArray.slice(-16);

      return {
        ciphertext: this.arrayBufferToBase64(ciphertext),
        iv: this.arrayBufferToBase64(iv),
        authTag: this.arrayBufferToBase64(authTag),
        algorithm: this.ALGORITHM,
        timestamp: Date.now(),
      };
    } catch (error) {
      throw new Error(`Encryption failed: ${error}`);
    }
  }

  /**
   * Decrypt data using AES-256-GCM
   */
  static async decrypt(
    encryptedData: EncryptedData,
    key: CryptoKey,
    metadata?: EncryptionMetadata
  ): Promise<string> {
    try {
      const iv = this.base64ToArrayBuffer(encryptedData.iv);
      const ciphertext = this.base64ToArrayBuffer(encryptedData.ciphertext);
      const authTag = this.base64ToArrayBuffer(encryptedData.authTag);

      // Combine ciphertext and auth tag
      const combined = new Uint8Array(ciphertext.byteLength + authTag.byteLength);
      combined.set(new Uint8Array(ciphertext), 0);
      combined.set(new Uint8Array(authTag), ciphertext.byteLength);

      const additionalData = metadata ? new TextEncoder().encode(JSON.stringify(metadata)) : undefined;

      const decryptedBuffer = await crypto.subtle.decrypt(
        {
          name: this.ALGORITHM,
          iv: iv,
          additionalData: additionalData,
          tagLength: this.TAG_LENGTH,
        },
        key,
        combined
      );

      return new TextDecoder().decode(decryptedBuffer);
    } catch (error) {
      throw new Error(`Decryption failed: ${error}`);
    }
  }

  // Helper methods
  private static arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private static base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}

// ============================================================================
// PASSWORD-BASED ENCRYPTION (PBKDF2)
// ============================================================================

export class PasswordEncryption {
  private static readonly ITERATIONS = 100000; // OWASP recommended minimum
  private static readonly HASH = 'SHA-256';
  private static readonly SALT_LENGTH = 16;

  /**
   * Derive an encryption key from a password using PBKDF2
   */
  static async deriveKey(password: string, salt?: Uint8Array): Promise<{ key: CryptoKey; salt: Uint8Array }> {
    try {
      const actualSalt = salt || crypto.getRandomValues(new Uint8Array(this.SALT_LENGTH));
      
      const passwordKey = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(password),
        'PBKDF2',
        false,
        ['deriveKey']
      );

      const derivedKey = await crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt: actualSalt.buffer as ArrayBuffer,
          iterations: this.ITERATIONS,
          hash: this.HASH,
        },
        passwordKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );

      return { key: derivedKey, salt: actualSalt };
    } catch (error) {
      throw new Error(`Key derivation failed: ${error}`);
    }
  }

  /**
   * Encrypt data with a password
   */
  static async encryptWithPassword(
    data: string,
    password: string,
    metadata?: EncryptionMetadata
  ): Promise<EncryptedData> {
    const { key, salt } = await this.deriveKey(password);
    const encrypted = await AESEncryption.encrypt(data, key, metadata);
    
    return {
      ...encrypted,
      salt: this.arrayBufferToBase64(salt),
    };
  }

  /**
   * Decrypt data with a password
   */
  static async decryptWithPassword(
    encryptedData: EncryptedData,
    password: string,
    metadata?: EncryptionMetadata
  ): Promise<string> {
    if (!encryptedData.salt) {
      throw new Error('Salt is required for password-based decryption');
    }

    const salt = this.base64ToArrayBuffer(encryptedData.salt);
    const { key } = await this.deriveKey(password, new Uint8Array(salt));
    
    return await AESEncryption.decrypt(encryptedData, key, metadata);
  }

  // Helper methods
  private static arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private static base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}

// ============================================================================
// HIGH-LEVEL API FOR PATIENT/USER DATA ENCRYPTION
// ============================================================================

export class SecureDataManager {
  /**
   * Encrypt patient data with ECC + AES hybrid encryption
   */
  static async encryptPatientData(
    patientData: any,
    recipientPublicKey: string,
    senderPrivateKey: string
  ): Promise<{ encrypted: EncryptedData; signature: string }> {
    try {
      // Derive shared secret using ECDH
      const sharedKey = await ECCEncryption.deriveSharedSecret(senderPrivateKey, recipientPublicKey);

      // Create metadata
      const metadata: EncryptionMetadata = {
        encryptedBy: 'system',
        encryptedAt: Date.now(),
        dataType: 'patient',
        version: '1.0',
      };

      // Encrypt data with AES-GCM
      const dataString = JSON.stringify(patientData);
      const encrypted = await AESEncryption.encrypt(dataString, sharedKey, metadata);

      // Sign the encrypted data for integrity
      const signature = await ECCEncryption.sign(encrypted.ciphertext, senderPrivateKey);

      return { encrypted, signature };
    } catch (error) {
      throw new Error(`Failed to encrypt patient data: ${error}`);
    }
  }

  /**
   * Decrypt patient data with ECC + AES hybrid encryption
   */
  static async decryptPatientData(
    encrypted: EncryptedData,
    signature: string,
    recipientPrivateKey: string,
    senderPublicKey: string
  ): Promise<any> {
    try {
      // Verify signature first
      const isValid = await ECCEncryption.verify(encrypted.ciphertext, signature, senderPublicKey);
      if (!isValid) {
        throw new Error('Invalid signature - data may have been tampered with');
      }

      // Derive shared secret
      const sharedKey = await ECCEncryption.deriveSharedSecret(recipientPrivateKey, senderPublicKey);

      // Create metadata
      const metadata: EncryptionMetadata = {
        encryptedBy: 'system',
        encryptedAt: encrypted.timestamp,
        dataType: 'patient',
        version: '1.0',
      };

      // Decrypt data
      const decryptedString = await AESEncryption.decrypt(encrypted, sharedKey, metadata);
      return JSON.parse(decryptedString);
    } catch (error) {
      throw new Error(`Failed to decrypt patient data: ${error}`);
    }
  }

  /**
   * Encrypt sensitive fields in an object
   */
  static async encryptFields(
    data: Record<string, any>,
    fieldsToEncrypt: string[],
    password: string
  ): Promise<Record<string, any>> {
    const result = { ...data };

    for (const field of fieldsToEncrypt) {
      if (result[field] !== undefined) {
        const value = typeof result[field] === 'string' ? result[field] : JSON.stringify(result[field]);
        result[field] = await PasswordEncryption.encryptWithPassword(value, password);
      }
    }

    return result;
  }

  /**
   * Decrypt sensitive fields in an object
   */
  static async decryptFields(
    data: Record<string, any>,
    fieldsToDecrypt: string[],
    password: string
  ): Promise<Record<string, any>> {
    const result = { ...data };

    for (const field of fieldsToDecrypt) {
      if (result[field] !== undefined && typeof result[field] === 'object') {
        const decrypted = await PasswordEncryption.decryptWithPassword(result[field], password);
        try {
          result[field] = JSON.parse(decrypted);
        } catch {
          result[field] = decrypted;
        }
      }
    }

    return result;
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Generate a secure random string
 */
export function generateSecureRandom(length: number = 32): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Hash data using SHA-256
 */
export async function hashData(data: string): Promise<string> {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Constant-time string comparison to prevent timing attacks
 */
export function secureCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}
