 import type { Request, Response, NextFunction } from 'express';
import { marketplaceService } from '../services/marketplace.service.js';
import { listingRepository } from '../repositories/listing.repository.js';
import { UnauthorizedError, ValidationError, NotFoundError } from '../errors/AppError.js';

export const marketplaceController = {
  // GET /marketplace
  async browse(req: Request, res: Response, next: NextFunction) {
    try {
      const tier = req.query['tier'] ? Number(req.query['tier']) : undefined;
      const minPrice = req.query['minPrice'] ? Number(req.query['minPrice']) : undefined;
      const maxPrice = req.query['maxPrice'] ? Number(req.query['maxPrice']) : undefined;
      const page = req.query['page'] ? Number(req.query['page']) : 1;

      const result = await listingRepository.findActive({
        tier, minPrice, maxPrice, page, pageSize: 20,
      });

      res.json({
        data: result,
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // POST /marketplace/list
  async createListing(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const { tokenId, tier, price, expiresAt } = req.body as {
        tokenId?: string;
        tier?: number;
        price?: number;
        expiresAt?: string;
      };

      if (!tokenId || !tier || !price) {
        throw new ValidationError({
          body: 'tokenId, tier and price are required',
        });
      }

      if (price <= 0) {
        throw new ValidationError({ price: 'Price must be greater than 0' });
      }

      if (tier < 1 || tier > 5) {
        throw new ValidationError({ tier: 'Tier must be between 1 and 5' });
      }

      const listing = await marketplaceService.createListing({
        tokenId,
        sellerId: req.user.userId,
        licenseTier: tier,
        price,
        expiresAt,
      });

      res.status(201).json({
        data: { listing },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // DELETE /marketplace/list/:id
  async cancelListing(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const listingId = req.params['id'] ?? '';
      await listingRepository.cancel(listingId, req.user.userId);

      res.json({
        data: { success: true },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // POST /marketplace/:listingId/buy
  async purchase(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const listingId = req.params['listingId'] ?? '';
      if (!listingId) throw new ValidationError({ listingId: 'Listing ID is required' });

      const transaction = await marketplaceService.purchase(
        listingId,
        req.user.userId
      );

      res.json({
        data: {
          transaction,
          message: 'Purchase successful! Rights have been transferred.',
        },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // GET /marketplace/transactions
  async getTransactions(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const transactions = await marketplaceService.getTransactions(req.user.userId);

      res.json({
        data: { transactions },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // POST /marketplace/credits/add (dev/admin only)
  async addCredits(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const { amount } = req.body as { amount?: number };
      if (!amount || amount <= 0) {
        throw new ValidationError({ amount: 'Amount must be greater than 0' });
      }

      const user = await marketplaceService.addCredits(req.user.userId, amount);

      res.json({
        data: { creditBalance: user.creditBalance },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // GET /marketplace/:listingId
  async getListing(req: Request, res: Response, next: NextFunction) {
    try {
      const listingId = req.params['listingId'] ?? '';
      const listing = await listingRepository.findById(listingId);
      if (!listing) throw new NotFoundError('Listing not found');

      res.json({
        data: { listing },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },
};
