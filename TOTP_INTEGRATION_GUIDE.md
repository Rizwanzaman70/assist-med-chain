# TOTP (Two-Factor Authentication) Integration Guide

## Overview

This guide explains how to integrate the TOTP authentication system into your existing application. The TOTP system adds an additional security layer without replacing your current login system.

## 📁 Files Created

### Backend Files
- [`server/middleware/totpMiddleware.ts`](assist-med-chain-main/server/middleware/totpMiddleware.ts) - TOTP verification middleware
- [`server/routes/totpRoutes.ts`](assist-med-chain-main/server/routes/totpRoutes.ts) - TOTP API endpoints
- [`server/types/user.ts`](assist-med-chain-main/server/types/user.ts) - User type definitions with TOTP fields
- [`server/TOTP_DEPENDENCIES.md`](assist-med-chain-main/server/TOTP_DEPENDENCIES.md) - Required npm packages

### Frontend Files
- [`src/components/TotpVerifyForm.tsx`](assist-med-chain-main/src/components/TotpVerifyForm.tsx) - 6-digit code input component
- [`src/pages/TotpSetup.tsx`](assist-med-chain-main/src/pages/TotpSetup.tsx) - TOTP setup page with QR code
- [`src/components/LoginWithTOTP.tsx`](assist-med-chain-main/src/components/LoginWithTOTP.tsx) - Example login flow with TOTP

## 🚀 Part 1: Backend Integration

### Step 1: Install Dependencies

```bash
npm install speakeasy qrcode
npm install --save-dev @types/speakeasy @types/qrcode @types/express
```

### Step 2: Update Database Schema

Add these fields to your users table:

**SQL (PostgreSQL/MySQL):**
```sql
ALTER TABLE users 
ADD COLUMN totp_secret VARCHAR(255) NULL,
ADD COLUMN totp_enabled BOOLEAN DEFAULT FALSE;
```

**MongoDB:**
```javascript
db.users.updateMany({}, {
  $set: {
    totp_secret: null,
    totp_enabled: false
  }
});
```

**Prisma:**
```prisma
model User {
  // ... existing fields
  totp_secret  String?  @db.VarChar(255)
  totp_enabled Boolean  @default(false)
}
```

### Step 3: Register TOTP Routes

In your main server file (e.g., `app.ts` or `server.ts`):

```typescript
// TOTP ADDITION
import totpRoutes from './routes/totpRoutes';

// ... existing code ...

// Register TOTP routes (requires authentication middleware)
app.use('/auth/totp', authMiddleware, totpRoutes);
```

### Step 4: Apply TOTP Middleware to Protected Routes

```typescript
// TOTP ADDITION
import { requireTOTP } from './middleware/totpMiddleware';

// Apply to routes that require TOTP verification
app.get('/api/sensitive-data', authMiddleware, requireTOTP, (req, res) => {
  // This route now requires TOTP verification
  res.json({ data: 'sensitive information' });
});
```

### Step 5: Update User Model

Ensure your user model includes TOTP fields:

```typescript
// TOTP ADDITION
interface User {
  // ... existing fields
  totp_secret?: string | null;
  totp_enabled: boolean;
}
```

### Step 6: Update Login Endpoint

Modify your login endpoint to check TOTP status:

```typescript
// In your login route
app.post('/auth/login', async (req, res) => {
  // ... existing authentication logic ...

  // TOTP ADDITION
  // After successful password verification
  const user = await getUserByEmail(email);
  
  res.json({
    success: true,
    user: {
      id: user.id,
      email: user.email,
      totp_enabled: user.totp_enabled, // Include TOTP status
    },
    requiresTOTP: user.totp_enabled, // Flag for frontend
  });
});
```

## 🎨 Part 2: Frontend Integration

### Step 1: Add TOTP Setup Route

In your router configuration:

```typescript
// TOTP ADDITION
import { TotpSetup } from '@/pages/TotpSetup';

// Add route (requires authentication)
<Route path="/totp-setup" element={<ProtectedRoute><TotpSetup /></ProtectedRoute>} />
```

### Step 2: Update Login Component

Replace your existing login component or modify it:

```typescript
// TOTP ADDITION
import { TotpVerifyForm } from '@/components/TotpVerifyForm';

function LoginPage() {
  const [showTOTPForm, setShowTOTPForm] = useState(false);

  const handleLogin = async (credentials) => {
    const response = await loginAPI(credentials);
    
    // TOTP ADDITION
    if (response.requiresTOTP) {
      setShowTOTPForm(true);
    } else {
      navigate('/dashboard');
    }
  };

  // TOTP ADDITION
  if (showTOTPForm) {
    return <TotpVerifyForm onVerify={handleTOTPVerify} onCancel={handleCancel} />;
  }

  return <LoginForm onSubmit={handleLogin} />;
}
```

### Step 3: Add TOTP Setup Link

In your user settings or profile page:

```tsx
// TOTP ADDITION
<Button onClick={() => navigate('/totp-setup')}>
  <Shield className="w-4 h-4 mr-2" />
  Enable Two-Factor Authentication
</Button>
```

### Step 4: Handle TOTP Verification

```typescript
// TOTP ADDITION
const handleTOTPVerify = async (token: string): Promise<boolean> => {
  try {
    const response = await fetch('/auth/totp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ token }),
    });

    const data = await response.json();

    if (data.success) {
      // Redirect to dashboard
      navigate('/dashboard');
      return true;
    }

    return false;
  } catch (error) {
    console.error('TOTP verification failed:', error);
    return false;
  }
};
```

## 🔗 Part 3: API Integration

### Backend API Endpoints

#### POST /auth/totp/setup
**Purpose:** Generate TOTP secret and QR code

**Request:**
```typescript
// No body required (uses authenticated session)
```

**Response:**
```json
{
  "success": true,
  "qrCode": "data:image/png;base64,...",
  "secret": "JBSWY3DPEHPK3PXP",
  "manualEntryKey": "JBSWY3DPEHPK3PXP"
}
```

#### POST /auth/totp/verify
**Purpose:** Verify TOTP token

**Request:**
```json
{
  "token": "123456"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "TOTP verified successfully"
}
```

**Response (Failure):**
```json
{
  "success": false,
  "message": "Invalid or expired code"
}
```

#### POST /auth/totp/disable
**Purpose:** Disable TOTP for a user

**Request:**
```json
{
  "confirmPassword": "user-password",
  "targetUserId": "optional-user-id"
}
```

**Response:**
```json
{
  "success": true,
  "message": "TOTP disabled successfully"
}
```

#### GET /auth/totp/status
**Purpose:** Check TOTP status

**Response:**
```json
{
  "success": true,
  "totp_enabled": true,
  "totp_verified": false
}
```

### Frontend API Calls

#### Setup TOTP
```typescript
const setupTOTP = async () => {
  const response = await fetch('/auth/totp/setup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`, // If using JWT
    },
    credentials: 'include',
  });

  return await response.json();
};
```

#### Verify TOTP
```typescript
const verifyTOTP = async (token: string) => {
  const response = await fetch('/auth/totp/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ token }),
  });

  return await response.json();
};
```

#### Disable TOTP
```typescript
const disableTOTP = async (password: string) => {
  const response = await fetch('/auth/totp/disable', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ confirmPassword: password }),
  });

  return await response.json();
};
```

## 🔒 Security Features

### Rate Limiting
- 5 verification attempts per minute per user
- Automatic lockout after max attempts
- Resets after 1 minute

### Token Validation
- 30-second token validity (TOTP standard)
- 1-step time window tolerance (±30 seconds)
- Base32 encoding for secrets

### Session Management
- TOTP verification stored in session
- Cleared on logout
- Required for protected routes

### Secret Storage
- Secrets never returned to client after setup
- Stored encrypted in database (recommended)
- Only accessible server-side

## 📱 User Experience Flow

### First-Time Setup
1. User navigates to `/totp-setup`
2. Backend generates secret and QR code
3. User scans QR code with authenticator app
4. User enters 6-digit code to confirm
5. TOTP enabled for user account

### Login with TOTP
1. User enters username/password
2. If TOTP enabled, show TOTP form
3. User enters 6-digit code from app
4. On success, redirect to dashboard
5. On failure (3 attempts), logout and return to login

### Disable TOTP
1. User navigates to settings
2. Clicks "Disable 2FA"
3. Confirms with password
4. TOTP disabled, secret removed

## 🧪 Testing

### Test TOTP Setup
```typescript
// Use a test secret for development
const testSecret = 'JBSWY3DPEHPK3PXP';

// Generate test tokens
import speakeasy from 'speakeasy';

const token = speakeasy.totp({
  secret: testSecret,
  encoding: 'base32',
});

console.log('Test token:', token);
```

### Test Rate Limiting
```bash
# Try 6 verification attempts rapidly
for i in {1..6}; do
  curl -X POST http://localhost:3000/auth/totp/verify \
    -H "Content-Type: application/json" \
    -d '{"token":"123456"}' \
    --cookie "session=..."
done
```

## 🐛 Troubleshooting

### Issue: QR Code Not Displaying
**Solution:** Ensure the QR code data URL includes the proper prefix:
```typescript
const qrCode = await QRCode.toDataURL(otpauth_url);
// Should start with: data:image/png;base64,
```

### Issue: Tokens Always Invalid
**Solution:** Check server time synchronization:
```bash
# Linux/Mac
date
# Should match actual time

# Sync time if needed
sudo ntpdate -s time.nist.gov
```

### Issue: Rate Limiting Not Working
**Solution:** Ensure session/user ID is consistent:
```typescript
// Use consistent identifier
const userId = req.user?.id || req.session?.userId;
```

### Issue: TOTP Not Required After Login
**Solution:** Check middleware order:
```typescript
// Correct order
app.use('/api/protected', authMiddleware, requireTOTP, handler);

// Wrong order (TOTP check before auth)
app.use('/api/protected', requireTOTP, authMiddleware, handler);
```

## 📚 Additional Resources

- [RFC 6238 - TOTP Specification](https://tools.ietf.org/html/rfc6238)
- [Google Authenticator](https://support.google.com/accounts/answer/1066447)
- [Authy](https://authy.com/)
- [speakeasy Documentation](https://github.com/speakeasyjs/speakeasy)
- [qrcode Documentation](https://github.com/soldair/node-qrcode)

## 🤝 Support

For issues or questions:
1. Check this integration guide
2. Review the example implementations
3. Test with the provided test utilities
4. Contact your development team

## ⚠️ Important Notes

- **Never** expose TOTP secrets to the client after initial setup
- Always use HTTPS in production
- Implement backup codes for account recovery
- Log all TOTP events for security auditing
- Consider implementing backup authentication methods
- Test thoroughly before deploying to production

## 🎯 Next Steps

1. ✅ Install dependencies
2. ✅ Update database schema
3. ✅ Register routes in your server
4. ✅ Update login flow
5. ✅ Add TOTP setup page
6. ✅ Test the complete flow
7. ✅ Deploy to production

Your TOTP authentication system is now ready to use!
