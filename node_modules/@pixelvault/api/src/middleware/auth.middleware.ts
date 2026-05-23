 import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { AuthSession } from '@pixelvault/shared';
import { UnauthorizedError, AccountBannedError } from '../errors/AppError.js';

// Adds the user property to every Express request
declare global {
  namespace Express {
    interface Request {
      user?: AuthSession;
    }
  }
}

function getSecret(): string {
  const secret = process.env['JWT_SECRET'];
  if (!secret) throw new Error('JWT_SECRET is not set in .env');
  return secret;
}

// Verifies the JWT token on protected routes
// Attaches { userId, walletAddress } to req.user on success
// Returns 401 if token is missing or invalid
export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const token =
    (req.cookies as Record<string, string> | undefined)?.['pvToken'] ??
    req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    next(new UnauthorizedError('No authentication token provided'));
    return;
  }

  try {
    const payload = jwt.verify(token, getSecret()) as AuthSession & {
      banned?: boolean;
    };

    if (payload.banned) {
      next(new AccountBannedError());
      return;
    }

    req.user = {
      userId: payload.userId,
      walletAddress: payload.walletAddress,
    };

    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired token'));
  }
}

// Issues a signed JWT — called by AuthService only, not directly in routes
export function issueToken(
  session: AuthSession & { banned?: boolean }
): string {
  return jwt.sign(session, getSecret(), { expiresIn: '7d' });
}
