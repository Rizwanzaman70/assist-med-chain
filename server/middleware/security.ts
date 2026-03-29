/**
 * Security Middleware for Medical Application
 * Implements OWASP Top 10 security controls
 */

import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cors from 'cors';
import crypto from 'crypto';

// ============================================================================
// 1. HTTPS & TRANSPORT SECURITY
// ============================================================================

/**
 * Force HTTPS redirect middleware
 * Severity: CRITICAL
 * OWASP: A02:2021 – Cryptographic Failures
 */
export const forceHTTPS = (req: Request, res: Response, next: NextFunction) => {
  if (process.env.NODE_ENV === 'production' && !req.secure && req.get('x-forwarded-proto') !== 'https') {
    return res.redirect(301, `https://${req.hostname}${req.url}`);
  }
  next();
};

/**
 * HSTS (HTTP Strict Transport Security) Headers
 * Severity: HIGH
 * Forces browsers to use HTTPS for 1 year
 */
export const hstsMiddleware = helmet.hsts({
  maxAge: 31536000, // 1 year in seconds
  includeSubDomains: true,
  preload: true,
});

// ============================================================================
// 2. CONTENT SECURITY POLICY (CSP)
// ============================================================================

/**
 * Content Security Policy to prevent XSS attacks
 * Severity: CRITICAL
 * OWASP: A03:2021 – Injection
 */
export const cspMiddleware = helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: [
      "'self'",
      "'unsafe-inline'", // Required for Vite HMR in development
      "'unsafe-eval'",   // Required for Vite in development
      "https://cdn.jsdelivr.net", // For external libraries if needed
    ],
    styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
    fontSrc: ["'self'", "https://fonts.gstatic.com"],
    imgSrc: ["'self'", "data:", "https:", "blob:"],
    connectSrc: [
      "'self'",
      "ws://localhost:*", // WebSocket for HMR
      "wss://localhost:*",
    ],
    frameSrc: ["'none'"],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
  },
  reportOnly: false,
});

// ============================================================================
// 3. SECURITY HEADERS
// ============================================================================

/**
 * Additional security headers
 * Severity: HIGH
 */
export const securityHeaders = [
  helmet.xFrameOptions({ action: 'deny' }), // Prevent clickjacking
  helmet.noSniff(), // Prevent MIME type sniffing
  helmet.referrerPolicy({ policy: 'strict-origin-when-cross-origin' }),
  helmet.dnsPrefetchControl({ allow: false }),
  helmet.ieNoOpen(),
  helmet.hidePoweredBy(),
];

/**
 * Custom security headers
 */
export const customSecurityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Permissions Policy (formerly Feature Policy)
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  // Remove sensitive headers
  res.removeHeader('X-Powered-By');
  
  next();
};

// ============================================================================
// 4. RATE LIMITING
// ============================================================================

/**
 * Rate limiter for authentication endpoints
 * Severity: CRITICAL
 * OWASP: A07:2021 – Identification and Authentication Failures
 * 
 * Limits: 5 attempts per 15 minutes per IP
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: {
    error: 'Too many login attempts. Please try again after 15 minutes.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  handler: (req, res) => {
    // Log failed rate limit attempts
    console.warn(`[SECURITY] Rate limit exceeded for IP: ${req.ip} on ${req.path}`);
    res.status(429).json({
      error: 'Too many requests',
      retryAfter: Math.ceil(req.rateLimit.resetTime / 1000),
    });
  },
});

/**
 * Rate limiter for API endpoints
 * Severity: HIGH
 * 
 * Limits: 100 requests per 15 minutes per IP
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: {
    error: 'API rate limit exceeded. Please slow down your requests.',
    code: 'API_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Strict rate limiter for sensitive operations
 * Severity: CRITICAL
 * 
 * Limits: 3 attempts per hour per IP
 */
export const strictRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  message: {
    error: 'Too many sensitive operations. Please try again later.',
    code: 'STRICT_RATE_LIMIT_EXCEEDED',
  },
  skipSuccessfulRequests: true,
});

// ============================================================================
// 5. CORS CONFIGURATION
// ============================================================================

/**
 * CORS middleware with strict origin validation
 * Severity: HIGH
 * OWASP: A05:2021 – Security Misconfiguration
 */
const allowedOrigins = process.env.VITE_ALLOWED_ORIGINS?.split(',') || [
  'http://localhost:8080',
  'http://localhost:3000',
];

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.warn(`[SECURITY] Blocked CORS request from unauthorized origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
  maxAge: 86400, // 24 hours
});

// ============================================================================
// 6. REQUEST VALIDATION
// ============================================================================

/**
 * Validate Content-Type for POST/PUT requests
 * Severity: MEDIUM
 * Prevents content-type confusion attacks
 */
export const validateContentType = (req: Request, res: Response, next: NextFunction) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    const contentType = req.get('Content-Type');
    
    if (!contentType || !contentType.includes('application/json')) {
      return res.status(415).json({
        error: 'Unsupported Media Type. Expected application/json',
        code: 'INVALID_CONTENT_TYPE',
      });
    }
  }
  next();
};

/**
 * Request size limiter
 * Severity: MEDIUM
 * Prevents DoS attacks via large payloads
 */
export const requestSizeLimiter = (maxSize: string = '10mb') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const contentLength = parseInt(req.get('Content-Length') || '0', 10);
    const maxBytes = parseSize(maxSize);
    
    if (contentLength > maxBytes) {
      return res.status(413).json({
        error: 'Request entity too large',
        maxSize,
        code: 'PAYLOAD_TOO_LARGE',
      });
    }
    next();
  };
};

function parseSize(size: string): number {
  const units: { [key: string]: number } = {
    b: 1,
    kb: 1024,
    mb: 1024 * 1024,
    gb: 1024 * 1024 * 1024,
  };
  
  const match = size.toLowerCase().match(/^(\d+(?:\.\d+)?)\s*([a-z]+)$/);
  if (!match) return 0;
  
  const [, num, unit] = match;
  return parseFloat(num) * (units[unit] || 1);
}

// ============================================================================
// 7. NONCE GENERATION FOR CSP
// ============================================================================

/**
 * Generate nonce for inline scripts (CSP)
 * Severity: HIGH
 */
export const nonceMiddleware = (req: Request, res: Response, next: NextFunction) => {
  res.locals.nonce = crypto.randomBytes(16).toString('base64');
  next();
};

// ============================================================================
// 8. SECURITY AUDIT LOGGING
// ============================================================================

/**
 * Log security-relevant events
 * Severity: MEDIUM
 * OWASP: A09:2021 – Security Logging and Monitoring Failures
 */
export const securityLogger = (req: Request, res: Response, next: NextFunction) => {
  const securityEvents = [
    '/api/auth/login',
    '/api/auth/logout',
    '/api/auth/mfa',
    '/api/admin',
    '/api/patient/sensitive',
  ];
  
  const shouldLog = securityEvents.some(path => req.path.startsWith(path));
  
  if (shouldLog) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      ip: req.ip,
      method: req.method,
      path: req.path,
      userAgent: req.get('User-Agent'),
      sessionId: req.session?.id || 'anonymous',
    };
    
    console.log('[SECURITY AUDIT]', JSON.stringify(logEntry));
  }
  
  next();
};

// ============================================================================
// 9. COMBINED SECURITY MIDDLEWARE
// ============================================================================

/**
 * Apply all security middleware in correct order
 */
export const applySecurityMiddleware = (app: any) => {
  // 1. Force HTTPS (must be first)
  app.use(forceHTTPS);
  
  // 2. CORS
  app.use(corsMiddleware);
  
  // 3. Helmet security headers
  app.use(hstsMiddleware);
  app.use(cspMiddleware);
  securityHeaders.forEach(middleware => app.use(middleware));
  app.use(customSecurityHeaders);
  
  // 4. Request validation
  app.use(validateContentType);
  app.use(requestSizeLimiter('10mb'));
  
  // 5. Nonce generation
  app.use(nonceMiddleware);
  
  // 6. Security logging
  app.use(securityLogger);
  
  // 7. Rate limiting (applied per-route in routes file)
  // app.use('/api/auth', authRateLimiter);
  // app.use('/api', apiRateLimiter);
};

export default {
  forceHTTPS,
  hstsMiddleware,
  cspMiddleware,
  securityHeaders,
  customSecurityHeaders,
  authRateLimiter,
  apiRateLimiter,
  strictRateLimiter,
  corsMiddleware,
  validateContentType,
  requestSizeLimiter,
  nonceMiddleware,
  securityLogger,
  applySecurityMiddleware,
};
