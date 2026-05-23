 import type { Request, Response, NextFunction } from 'express';
import type { LicenseTier } from '@pixelvault/shared';
import { UnauthorizedError, InsufficientTierError } from '../errors/AppError.js';

// Factory function that returns a middleware enforcing a minimum license tier
// Usage: router.get('/pages/:id/code', authenticate, requireTier(4), controller)
// The check happens BEFORE the protected data is fetched — never after
export function requireTier(minTier: LicenseTier) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }

    const tokenId = req.params['tokenId'] ?? req.params['id'];

    if (!tokenId) {
      next();
      return;
    }

    try {
      const { licenseService } = await import(
        '../services/license.service.js'
      );

      const actualTier = await licenseService.getUserTier(
        req.user.userId,
        tokenId
      );

      if (actualTier < minTier) {
        // Log every rejected access attempt per spec
        console.warn('[license-check] insufficient tier', {
          userId: req.user.userId,
          tokenId,
          requiredTier: minTier,
          actualTier,
          path: req.path,
        });

        next(new InsufficientTierError(minTier, actualTier));
        return;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
