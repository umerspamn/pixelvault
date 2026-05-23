 import rateLimit from 'express-rate-limit';

// 100 requests per minute — applied to all routes
export const generalLimiter = rateLimit({
  windowMs: 60_000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Rate limit exceeded',
    code: 'RATE_LIMITED',
    requestId: 'rate-limited',
  },
});

// 10 requests per minute — applied to /auth/* routes only
export const authLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many auth attempts',
    code: 'RATE_LIMITED',
    requestId: 'rate-limited',
  },
});

// 30 requests per minute — applied to /assets/preview/* routes only
export const assetLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Rate limit exceeded',
    code: 'RATE_LIMITED',
    requestId: 'rate-limited',
  },
});
