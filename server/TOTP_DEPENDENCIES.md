# TOTP Dependencies Installation Guide

## Required NPM Packages

Install the following packages for TOTP functionality:

```bash
# Production dependencies
npm install speakeasy qrcode

# Development dependencies (TypeScript types)
npm install --save-dev @types/speakeasy @types/qrcode @types/express
```

## Package Details

### speakeasy
- **Version**: ^2.0.0
- **Purpose**: TOTP generation and verification
- **Features**:
  - RFC 6238 compliant TOTP implementation
  - Support for Google Authenticator
  - Configurable time windows
  - Base32 encoding

### qrcode
- **Version**: ^1.5.0
- **Purpose**: QR code generation for authenticator apps
- **Features**:
  - Generate QR codes as Data URLs (base64)
  - Support for various output formats
  - High compatibility with authenticator apps

## Add to package.json

If you prefer to manually add to your `package.json`:

```json
{
  "dependencies": {
    "speakeasy": "^2.0.0",
    "qrcode": "^1.5.3"
  },
  "devDependencies": {
    "@types/speakeasy": "^2.0.7",
    "@types/qrcode": "^1.5.0",
    "@types/express": "^4.17.17"
  }
}
```

Then run:
```bash
npm install
```

## Verification

After installation, verify the packages are installed:

```bash
npm list speakeasy qrcode
```

You should see output similar to:
```
├── speakeasy@2.0.0
└── qrcode@1.5.3
```

## Usage Example

```typescript
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';

// Generate secret
const secret = speakeasy.generateSecret({
  name: 'MyApp',
  length: 32
});

// Generate QR code
const qrCode = await QRCode.toDataURL(secret.otpauth_url);

// Verify token
const verified = speakeasy.totp.verify({
  secret: secret.base32,
  encoding: 'base32',
  token: '123456',
  window: 1
});
```

## Troubleshooting

### Issue: Module not found
**Solution**: Ensure you've run `npm install` after adding the dependencies

### Issue: TypeScript errors
**Solution**: Install the @types packages and restart your TypeScript server

### Issue: QR code not displaying
**Solution**: Ensure the Data URL is properly formatted and includes the `data:image/png;base64,` prefix
