# 🚀 SECURITY IMPLEMENTATION GUIDE
## Step-by-Step Instructions for Hardening the Medical Application

---

## 📋 PREREQUISITES

Before implementing security fixes, ensure you have:

1. **Node.js** v18+ installed
2. **npm** or **yarn** package manager
3. **Git** for version control
4. **SSL/TLS certificates** for HTTPS (development: self-signed, production: Let's Encrypt)
5. **Redis** for session storage (optional but recommended)
6. **Environment variables** configured

---

## 🔧 PHASE 1: IMMEDIATE FIXES (Day 1)

### Step 1: Fix Critical CVE Vulnerability

```bash
# Navigate to project directory
cd assist-med-chain-main

# Fix the flatted vulnerability
npm audit fix --force

# Verify the fix
npm audit

# Expected output: 0 vulnerabilities
```

**Verification:**
```bash
npm list flatted
# Should show version > 3.4.1
```

---

### Step 2: Configure Environment Variables

```bash
# Copy the example file
cp .env.example .env

# Edit .env with your actual values
nano .env  # or use your preferred editor
```

**Required values:**
```bash
VITE_CLAUDE_API_KEY=sk-ant-xxxxx  # Get from https://console.anthropic.com
VITE_QWEN_API_KEY=sk-xxxxx        # Get from https://dashscope.aliyun.com
VITE_FHIR_BASE_URL=https://your-fhir-server.com/fhir
```

**⚠️ CRITICAL:** Never commit `.env` to version control!

```bash
# Verify .env is ignored
git status
# .env should NOT appear in untracked files
```

---

### Step 3: Install Security Dependencies

```bash
# Install backend security packages
npm install --save express helmet cors express-rate-limit express-session connect-redis redis bcrypt argon2 otpauth qrcode

# Install development dependencies
npm install --save-dev @types/express @types/cors @types/express-session @types/bcrypt

# Install faker for patient data generation
npm install --save-dev @faker-js/faker
```

---

### Step 4: Generate SSL Certificates (Development)

```bash
# Create certs directory
mkdir -p certs

# Generate self-signed certificate (development only)
openssl req -x509 -newkey rsa:4096 -keyout certs/private-key.pem -out certs/certificate.pem -days 365 -nodes

# For production, use Let's Encrypt:
# sudo certbot certonly --standalone -d yourdomain.com
```

---

## 🛡️ PHASE 2: BACKEND SECURITY (Week 1)

### Step 5: Create Express Server

Create `server/index.ts`:

```typescript
import express from 'express';
import https from 'https';
import fs from 'fs';
import { applySecurityMiddleware } from './middleware/security';

const app = express();
const PORT = process.env.PORT || 3000;
const HTTPS_PORT = process.env.HTTPS_PORT || 3443;

// Apply all security middleware
applySecurityMiddleware(app);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/patients', require('./routes/patients'));

// HTTPS server
if (process.env.NODE_ENV === 'production') {
  const httpsOptions = {
    key: fs.readFileSync('./certs/private-key.pem'),
    cert: fs.readFileSync('./certs/certificate.pem'),
  };
  
  https.createServer(httpsOptions, app).listen(HTTPS_PORT, () => {
    console.log(`🔒 HTTPS server running on port ${HTTPS_PORT}`);
  });
} else {
  app.listen(PORT, () => {
    console.log(`🚀 HTTP server running on port ${PORT} (development mode)`);
  });
}
```

---

### Step 6: Implement Authentication

Create `server/middleware/auth.ts`:

```typescript
import bcrypt from 'bcrypt';
import { Request, Response, NextFunction } from 'express';

const SALT_ROUNDS = 12;

// Password hashing
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Password strength validation
export function validatePasswordStrength(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (password.length < 12) {
    errors.push('Password must be at least 12 characters');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain an uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain a lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain a number');
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain a special character');
  }
  
  return { valid: errors.length === 0, errors };
}

// Authentication middleware
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

// Login attempt tracking
const loginAttempts = new Map<string, { count: number; lastAttempt: number }>();

export function trackLoginAttempt(identifier: string): boolean {
  const now = Date.now();
  const attempts = loginAttempts.get(identifier);
  
  if (!attempts) {
    loginAttempts.set(identifier, { count: 1, lastAttempt: now });
    return true;
  }
  
  // Reset after 15 minutes
  if (now - attempts.lastAttempt > 15 * 60 * 1000) {
    loginAttempts.set(identifier, { count: 1, lastAttempt: now });
    return true;
  }
  
  // Lock after 5 attempts
  if (attempts.count >= 5) {
    return false;
  }
  
  attempts.count++;
  attempts.lastAttempt = now;
  return true;
}

export function resetLoginAttempts(identifier: string) {
  loginAttempts.delete(identifier);
}
```

---

### Step 7: Implement MFA

Create `server/utils/mfa.ts`:

```typescript
import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';

export async function generateMFASecret(userId: string): Promise<{
  secret: string;
  qrCode: string;
  backupCodes: string[];
}> {
  const totp = new OTPAuth.TOTP({
    issuer: 'MedAgent',
    label: userId,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
  });
  
  const secret = totp.secret.base32;
  const otpauthURL = totp.toString();
  const qrCode = await QRCode.toDataURL(otpauthURL);
  
  // Generate backup codes
  const backupCodes = Array.from({ length: 10 }, () => 
    Math.random().toString(36).substring(2, 10).toUpperCase()
  );
  
  return { secret, qrCode, backupCodes };
}

export function verifyMFAToken(secret: string, token: string): boolean {
  const totp = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret) });
  const delta = totp.validate({ token, window: 1 });
  return delta !== null;
}

export function verifyBackupCode(storedCodes: string[], providedCode: string): boolean {
  const index = storedCodes.indexOf(providedCode.toUpperCase());
  if (index !== -1) {
    storedCodes.splice(index, 1); // Remove used code
    return true;
  }
  return false;
}
```

---

### Step 8: Implement Session Management

Create `server/middleware/session.ts`:

```typescript
import session from 'express-session';
import RedisStore from 'connect-redis';
import { createClient } from 'redis';

// Redis client
const redisClient = createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
});

redisClient.connect().catch(console.error);

// Session middleware
export const sessionMiddleware = session({
  store: new RedisStore({ client: redisClient }),
  secret: process.env.SESSION_SECRET || 'change-this-in-production',
  resave: false,
  saveUninitialized: false,
  name: 'medagent.sid',
  cookie: {
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    httpOnly: true, // No JavaScript access
    maxAge: 30 * 60 * 1000, // 30 minutes
    sameSite: 'strict',
  },
});

// Session timeout middleware
export function sessionTimeout(req: any, res: any, next: any) {
  if (req.session.lastActivity) {
    const elapsed = Date.now() - req.session.lastActivity;
    const timeout = 30 * 60 * 1000; // 30 minutes
    
    if (elapsed > timeout) {
      req.session.destroy(() => {
        res.status(401).json({ error: 'Session expired' });
      });
      return;
    }
  }
  
  req.session.lastActivity = Date.now();
  next();
}
```

---

## 🔐 PHASE 3: INPUT VALIDATION (Week 2)

### Step 9: Implement Input Sanitization

Create `server/utils/sanitization.ts`:

```typescript
import DOMPurify from 'isomorphic-dompurify';
import validator from 'validator';

export function sanitizeString(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });
}

export function sanitizeHTML(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: [],
  });
}

export function validateEmail(email: string): boolean {
  return validator.isEmail(email);
}

export function validateMRN(mrn: string): boolean {
  return /^[A-Z0-9]{6,12}$/.test(mrn);
}

export function validateDate(date: string): boolean {
  return validator.isISO8601(date);
}

export function sanitizePatientData(data: any): any {
  return {
    ...data,
    name: sanitizeString(data.name),
    notes: sanitizeHTML(data.notes),
    // Add more fields as needed
  };
}
```

---

### Step 10: Implement File Upload Security

Create `server/middleware/fileUpload.ts`:

```typescript
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';

const UPLOAD_DIR = './uploads/temp';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => {
    const uniqueName = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueName}${ext}`);
  },
});

const fileFilter = (req: any, file: any, cb: any) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.pdf'];
  
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (!allowedTypes.includes(file.mimetype) || !allowedExtensions.includes(ext)) {
    return cb(new Error('Invalid file type'), false);
  }
  
  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 5,
  },
});

// Virus scanning (integrate ClamAV)
export async function scanFile(filePath: string): Promise<boolean> {
  // TODO: Integrate with ClamAV or similar
  // For now, just check file exists
  return fs.existsSync(filePath);
}

// Clean up old files
export function cleanupOldFiles() {
  const files = fs.readdirSync(UPLOAD_DIR);
  const now = Date.now();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  
  files.forEach(file => {
    const filePath = path.join(UPLOAD_DIR, file);
    const stats = fs.statSync(filePath);
    
    if (now - stats.mtimeMs > maxAge) {
      fs.unlinkSync(filePath);
    }
  });
}

// Run cleanup every hour
setInterval(cleanupOldFiles, 60 * 60 * 1000);
```

---

## 📊 PHASE 4: MONITORING & LOGGING (Week 3)

### Step 11: Implement Audit Logging

Create `server/utils/auditLogger.ts`:

```typescript
import winston from 'winston';
import path from 'path';

const logDir = './logs';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ 
      filename: path.join(logDir, 'error.log'), 
      level: 'error' 
    }),
    new winston.transports.File({ 
      filename: path.join(logDir, 'audit.log') 
    }),
    new winston.transports.File({ 
      filename: path.join(logDir, 'security.log'), 
      level: 'warn' 
    }),
  ],
});

// Console logging in development
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple(),
  }));
}

export function logSecurityEvent(event: {
  type: 'login' | 'logout' | 'access_denied' | 'data_access' | 'mfa_enabled' | 'password_change';
  userId: string;
  ip: string;
  userAgent?: string;
  details?: any;
}) {
  logger.warn({
    timestamp: new Date().toISOString(),
    category: 'security',
    ...event,
  });
}

export function logAuditEvent(event: {
  action: string;
  userId: string;
  resourceType: string;
  resourceId: string;
  changes?: any;
}) {
  logger.info({
    timestamp: new Date().toISOString(),
    category: 'audit',
    ...event,
  });
}

export function logError(error: Error, context?: any) {
  logger.error({
    timestamp: new Date().toISOString(),
    message: error.message,
    stack: error.stack,
    context,
  });
}

export default logger;
```

---

## 🧪 PHASE 5: TESTING (Week 4)

### Step 12: Security Testing

```bash
# Install security testing tools
npm install --save-dev jest supertest @types/jest @types/supertest

# Run security audit
npm audit

# Run dependency check
npm outdated

# Test rate limiting
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test"}' \
  --repeat 10

# Test HTTPS redirect
curl -I http://localhost:3000/health

# Test security headers
curl -I https://localhost:3443/health
```

---

## 📦 DEPLOYMENT CHECKLIST

### Pre-Deployment

- [ ] All environment variables configured in production
- [ ] SSL/TLS certificates installed
- [ ] Redis server running and accessible
- [ ] Database backups configured
- [ ] Monitoring and alerting set up
- [ ] Incident response plan documented
- [ ] Security audit completed
- [ ] Penetration testing performed

### Production Configuration

```bash
# .env.production
NODE_ENV=production
HTTPS_PORT=443
SESSION_SECRET=<generate-strong-random-secret>
REDIS_HOST=<production-redis-host>
REDIS_PASSWORD=<redis-password>
VITE_CLAUDE_API_KEY=<production-api-key>
VITE_QWEN_API_KEY=<production-api-key>
```

### Post-Deployment

- [ ] Verify HTTPS is working
- [ ] Test authentication flow
- [ ] Verify MFA is working
- [ ] Check audit logs are being written
- [ ] Monitor error rates
- [ ] Set up automated backups
- [ ] Schedule security reviews

---

## 🚨 INCIDENT RESPONSE

### If a Security Breach Occurs:

1. **Contain**: Immediately revoke all sessions
2. **Investigate**: Review audit logs
3. **Notify**: Inform affected users (HIPAA requirement)
4. **Remediate**: Fix the vulnerability
5. **Document**: Create incident report
6. **Review**: Update security procedures

---

## 📚 ADDITIONAL RESOURCES

- [OWASP Top 10](https://owasp.org/Top10/)
- [HIPAA Security Rule](https://www.hhs.gov/hipaa/for-professionals/security/index.html)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)

---

## 🆘 SUPPORT

For security issues, contact: security@medagent.example.com

**DO NOT** disclose security vulnerabilities publicly.

---

**Last Updated:** March 28, 2026  
**Version:** 1.0.0
