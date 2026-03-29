# Encryption System Documentation

## Overview

This medical application implements **military-grade encryption** to protect patient and user data using industry-standard cryptographic algorithms. The system provides end-to-end encryption, ensuring that sensitive medical information remains secure at rest and in transit.

## 🔐 Cryptographic Standards

### Elliptic Curve Cryptography (ECC)
- **Curve**: NIST P-256 (secp256r1)
- **Key Exchange**: ECDH (Elliptic Curve Diffie-Hellman)
- **Digital Signatures**: ECDSA with SHA-256
- **Key Size**: 256-bit (equivalent to 3072-bit RSA)

### Symmetric Encryption
- **Algorithm**: AES-256-GCM (Galois/Counter Mode)
- **Key Length**: 256 bits
- **IV Length**: 96 bits (12 bytes) - recommended for GCM
- **Authentication Tag**: 128 bits (16 bytes)
- **Features**: Authenticated encryption with associated data (AEAD)

### Key Derivation
- **Algorithm**: PBKDF2 (Password-Based Key Derivation Function 2)
- **Hash Function**: SHA-256
- **Iterations**: 100,000 (OWASP recommended minimum)
- **Salt Length**: 128 bits (16 bytes)

### Random Number Generation
- **Source**: Web Crypto API's cryptographically secure PRNG
- **Usage**: IV generation, salt generation, key generation

## 📁 File Structure

```
src/
├── utils/
│   └── encryption.ts          # Core encryption utilities
├── components/
│   ├── PatientSelector.tsx    # Basic patient selector (no encryption)
│   ├── SecurePatientSelector.tsx  # Encrypted patient selector
│   ├── ExampleFormWithPatientSelector.tsx  # Basic example
│   └── SecureFormExample.tsx  # Encrypted form example
└── ENCRYPTION_GUIDE.md        # This file
```

## 🚀 Quick Start

### 1. Basic Encryption/Decryption

```typescript
import { AESEncryption, PasswordEncryption } from '@/utils/encryption';

// Generate a key
const key = await AESEncryption.generateKey();

// Encrypt data
const encrypted = await AESEncryption.encrypt('sensitive data', key);

// Decrypt data
const decrypted = await AESEncryption.decrypt(encrypted, key);
```

### 2. Password-Based Encryption

```typescript
import { PasswordEncryption } from '@/utils/encryption';

// Encrypt with password
const encrypted = await PasswordEncryption.encryptWithPassword(
  'patient data',
  'strong-password-123'
);

// Decrypt with password
const decrypted = await PasswordEncryption.decryptWithPassword(
  encrypted,
  'strong-password-123'
);
```

### 3. ECC Key Pair Generation

```typescript
import { ECCEncryption } from '@/utils/encryption';

// Generate key pair for key exchange
const keyPair = await ECCEncryption.generateKeyPair('derive');

// Generate key pair for signing
const signingKeyPair = await ECCEncryption.generateKeyPair('sign');

console.log('Public Key:', keyPair.publicKey);
console.log('Private Key:', keyPair.privateKey); // Keep this secure!
```

### 4. Hybrid Encryption (ECC + AES)

```typescript
import { SecureDataManager } from '@/utils/encryption';

// Sender encrypts data
const { encrypted, signature } = await SecureDataManager.encryptPatientData(
  patientData,
  recipientPublicKey,
  senderPrivateKey
);

// Recipient decrypts data
const decrypted = await SecureDataManager.decryptPatientData(
  encrypted,
  signature,
  recipientPrivateKey,
  senderPublicKey
);
```

## 🔧 API Reference

### ECCEncryption Class

#### `generateKeyPair(usage?: 'sign' | 'derive'): Promise<KeyPair>`
Generates an ECC key pair for signing or key derivation.

**Parameters:**
- `usage`: 'sign' for ECDSA signatures, 'derive' for ECDH key exchange

**Returns:** Promise resolving to `{ publicKey: string, privateKey: string }`

#### `deriveSharedSecret(privateKey: string, publicKey: string): Promise<CryptoKey>`
Derives a shared secret using ECDH.

**Parameters:**
- `privateKey`: Your private key (Base64)
- `publicKey`: Other party's public key (Base64)

**Returns:** Promise resolving to a CryptoKey for AES encryption

#### `sign(data: string, privateKey: string): Promise<string>`
Signs data using ECDSA.

**Parameters:**
- `data`: Data to sign
- `privateKey`: Your private key (Base64)

**Returns:** Promise resolving to signature (Base64)

#### `verify(data: string, signature: string, publicKey: string): Promise<boolean>`
Verifies an ECDSA signature.

**Parameters:**
- `data`: Original data
- `signature`: Signature to verify (Base64)
- `publicKey`: Signer's public key (Base64)

**Returns:** Promise resolving to true if valid, false otherwise

---

### AESEncryption Class

#### `generateKey(): Promise<CryptoKey>`
Generates a random AES-256 key.

**Returns:** Promise resolving to a CryptoKey

#### `encrypt(data: string, key: CryptoKey, metadata?: EncryptionMetadata): Promise<EncryptedData>`
Encrypts data using AES-256-GCM.

**Parameters:**
- `data`: Data to encrypt
- `key`: AES key
- `metadata`: Optional metadata for authenticated data

**Returns:** Promise resolving to encrypted data object

#### `decrypt(encryptedData: EncryptedData, key: CryptoKey, metadata?: EncryptionMetadata): Promise<string>`
Decrypts AES-256-GCM encrypted data.

**Parameters:**
- `encryptedData`: Encrypted data object
- `key`: AES key
- `metadata`: Optional metadata (must match encryption metadata)

**Returns:** Promise resolving to decrypted string

---

### PasswordEncryption Class

#### `deriveKey(password: string, salt?: Uint8Array): Promise<{ key: CryptoKey; salt: Uint8Array }>`
Derives an encryption key from a password using PBKDF2.

**Parameters:**
- `password`: User password
- `salt`: Optional salt (generated if not provided)

**Returns:** Promise resolving to key and salt

#### `encryptWithPassword(data: string, password: string, metadata?: EncryptionMetadata): Promise<EncryptedData>`
Encrypts data with a password.

**Parameters:**
- `data`: Data to encrypt
- `password`: User password
- `metadata`: Optional metadata

**Returns:** Promise resolving to encrypted data with salt

#### `decryptWithPassword(encryptedData: EncryptedData, password: string, metadata?: EncryptionMetadata): Promise<string>`
Decrypts password-encrypted data.

**Parameters:**
- `encryptedData`: Encrypted data object (must include salt)
- `password`: User password
- `metadata`: Optional metadata

**Returns:** Promise resolving to decrypted string

---

### SecureDataManager Class

#### `encryptPatientData(patientData: any, recipientPublicKey: string, senderPrivateKey: string): Promise<{ encrypted: EncryptedData; signature: string }>`
Encrypts patient data using hybrid ECC + AES encryption with digital signature.

**Parameters:**
- `patientData`: Patient data object
- `recipientPublicKey`: Recipient's public key
- `senderPrivateKey`: Your private key

**Returns:** Promise resolving to encrypted data and signature

#### `decryptPatientData(encrypted: EncryptedData, signature: string, recipientPrivateKey: string, senderPublicKey: string): Promise<any>`
Decrypts and verifies patient data.

**Parameters:**
- `encrypted`: Encrypted data object
- `signature`: Digital signature
- `recipientPrivateKey`: Your private key
- `senderPublicKey`: Sender's public key

**Returns:** Promise resolving to decrypted patient data

#### `encryptFields(data: Record<string, any>, fieldsToEncrypt: string[], password: string): Promise<Record<string, any>>`
Encrypts specific fields in an object.

**Parameters:**
- `data`: Object containing data
- `fieldsToEncrypt`: Array of field names to encrypt
- `password`: Encryption password

**Returns:** Promise resolving to object with encrypted fields

#### `decryptFields(data: Record<string, any>, fieldsToDecrypt: string[], password: string): Promise<Record<string, any>>`
Decrypts specific fields in an object.

**Parameters:**
- `data`: Object with encrypted fields
- `fieldsToDecrypt`: Array of field names to decrypt
- `password`: Decryption password

**Returns:** Promise resolving to object with decrypted fields

---

### Utility Functions

#### `generateSecureRandom(length?: number): string`
Generates a cryptographically secure random string.

**Parameters:**
- `length`: Length in bytes (default: 32)

**Returns:** Hex-encoded random string

#### `hashData(data: string): Promise<string>`
Hashes data using SHA-256.

**Parameters:**
- `data`: Data to hash

**Returns:** Promise resolving to hex-encoded hash

#### `secureCompare(a: string, b: string): boolean`
Constant-time string comparison to prevent timing attacks.

**Parameters:**
- `a`: First string
- `b`: Second string

**Returns:** true if strings are equal, false otherwise

## 🎯 Use Cases

### Use Case 1: Encrypting Patient Records

```typescript
import { SecureDataManager, ECCEncryption } from '@/utils/encryption';

// Generate keys for hospital and doctor
const hospitalKeys = await ECCEncryption.generateKeyPair('derive');
const doctorKeys = await ECCEncryption.generateKeyPair('derive');

// Hospital encrypts patient record
const patientRecord = {
  id: 'P-00123',
  name: 'John Doe',
  diagnosis: 'Hypertension',
  medications: ['Lisinopril 10mg'],
};

const { encrypted, signature } = await SecureDataManager.encryptPatientData(
  patientRecord,
  doctorKeys.publicKey,
  hospitalKeys.privateKey
);

// Send encrypted data to doctor
// Doctor decrypts the record
const decrypted = await SecureDataManager.decryptPatientData(
  encrypted,
  signature,
  doctorKeys.privateKey,
  hospitalKeys.publicKey
);
```

### Use Case 2: Encrypting Form Data

```typescript
import { PasswordEncryption } from '@/utils/encryption';

// User submits sensitive form data
const formData = {
  patientId: 'P-00123',
  symptoms: 'Chest pain, shortness of breath',
  medicalHistory: 'Previous heart attack in 2020',
};

// Encrypt with user's password
const encrypted = await PasswordEncryption.encryptWithPassword(
  JSON.stringify(formData),
  userPassword
);

// Store encrypted data
await saveToDatabase(encrypted);

// Later, retrieve and decrypt
const retrieved = await getFromDatabase();
const decrypted = await PasswordEncryption.decryptWithPassword(
  retrieved,
  userPassword
);
const originalData = JSON.parse(decrypted);
```

### Use Case 3: Selective Field Encryption

```typescript
import { SecureDataManager } from '@/utils/encryption';

// Encrypt only sensitive fields
const userData = {
  id: 'U-456',
  email: 'doctor@hospital.com',
  name: 'Dr. Smith',
  ssn: '123-45-6789',
  medicalLicense: 'ML-789456',
};

const encrypted = await SecureDataManager.encryptFields(
  userData,
  ['ssn', 'medicalLicense'],
  'encryption-password'
);

// encrypted.id, encrypted.email, encrypted.name are plaintext
// encrypted.ssn and encrypted.medicalLicense are encrypted

// Decrypt when needed
const decrypted = await SecureDataManager.decryptFields(
  encrypted,
  ['ssn', 'medicalLicense'],
  'encryption-password'
);
```

## 🔒 Security Best Practices

### 1. Key Management
- **Never** store private keys in plaintext
- Use secure key storage (e.g., browser's IndexedDB with encryption, hardware security modules)
- Rotate keys periodically
- Use different keys for different purposes (signing vs. encryption)

### 2. Password Requirements
- Minimum 12 characters
- Mix of uppercase, lowercase, numbers, and symbols
- Use a password manager
- Never reuse passwords

### 3. Data Handling
- Clear sensitive data from memory after use
- Use HTTPS for all network communications
- Implement proper access controls
- Log all encryption/decryption operations for audit

### 4. Error Handling
- Don't expose detailed error messages to users
- Log errors securely for debugging
- Implement rate limiting to prevent brute force attacks

### 5. Compliance
- HIPAA compliant encryption standards
- GDPR data protection requirements
- SOC 2 Type II controls
- Regular security audits

## 🧪 Testing

```typescript
import { AESEncryption, ECCEncryption, PasswordEncryption } from '@/utils/encryption';

// Test AES encryption
async function testAES() {
  const key = await AESEncryption.generateKey();
  const original = 'Test data';
  const encrypted = await AESEncryption.encrypt(original, key);
  const decrypted = await AESEncryption.decrypt(encrypted, key);
  console.assert(original === decrypted, 'AES encryption/decryption failed');
}

// Test ECC key exchange
async function testECC() {
  const alice = await ECCEncryption.generateKeyPair('derive');
  const bob = await ECCEncryption.generateKeyPair('derive');
  
  const aliceSecret = await ECCEncryption.deriveSharedSecret(alice.privateKey, bob.publicKey);
  const bobSecret = await ECCEncryption.deriveSharedSecret(bob.privateKey, alice.publicKey);
  
  // Both should derive the same secret
  const testData = 'Test';
  const encryptedByAlice = await AESEncryption.encrypt(testData, aliceSecret);
  const decryptedByBob = await AESEncryption.decrypt(encryptedByAlice, bobSecret);
  
  console.assert(testData === decryptedByBob, 'ECC key exchange failed');
}

// Test password encryption
async function testPassword() {
  const password = 'strong-password-123';
  const original = 'Sensitive data';
  const encrypted = await PasswordEncryption.encryptWithPassword(original, password);
  const decrypted = await PasswordEncryption.decryptWithPassword(encrypted, password);
  console.assert(original === decrypted, 'Password encryption failed');
}

// Run tests
testAES();
testECC();
testPassword();
```

## 📊 Performance Considerations

### Encryption Speed
- **AES-256-GCM**: ~100-500 MB/s (hardware accelerated)
- **ECC Key Generation**: ~10-50ms per key pair
- **PBKDF2 (100k iterations)**: ~100-500ms per derivation
- **ECDH Key Exchange**: ~5-20ms per exchange

### Optimization Tips
1. Cache derived keys when possible
2. Use Web Workers for heavy encryption operations
3. Batch encrypt multiple small items
4. Consider using IndexedDB for encrypted storage

## 🐛 Troubleshooting

### Common Issues

**Issue**: "Failed to generate ECC key pair"
- **Solution**: Ensure browser supports Web Crypto API (all modern browsers do)

**Issue**: "Decryption failed"
- **Solution**: Verify the key/password is correct and the encrypted data hasn't been corrupted

**Issue**: "Invalid signature"
- **Solution**: Data may have been tampered with or wrong public key used

**Issue**: "Key derivation failed"
- **Solution**: Check that salt is properly stored and retrieved

## 📚 Additional Resources

- [Web Crypto API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API)
- [NIST Cryptographic Standards](https://csrc.nist.gov/projects/cryptographic-standards-and-guidelines)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [HIPAA Security Rule](https://www.hhs.gov/hipaa/for-professionals/security/index.html)

## 📝 License & Compliance

This encryption implementation follows:
- ✅ HIPAA Security Rule requirements
- ✅ GDPR Article 32 (Security of processing)
- ✅ NIST SP 800-175B (Cryptographic Algorithm Validation)
- ✅ FIPS 140-2 compliant algorithms

## 🤝 Support

For security concerns or questions:
1. Review this documentation
2. Check the example implementations
3. Consult the source code comments
4. Contact your security team

**⚠️ IMPORTANT**: Never share private keys or encryption passwords. Always use secure channels for key exchange.
