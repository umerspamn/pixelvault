import type { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service.js';
import { issueToken } from '../middleware/auth.middleware.js';
import { ValidationError } from '../errors/AppError.js';

export const authController = {
  async getNonce(req: Request, res: Response, next: NextFunction) {
    try {
      const wallet = req.query['wallet'] as string | undefined;
      if (!wallet) {
        throw new ValidationError({ wallet: 'Wallet address is required' });
      }
      const nonce = await authService.generateNonce(wallet);
      res.json({
        data: { nonce },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  async verify(req: Request, res: Response, next: NextFunction) {
    try {
      const { walletAddress, nonce, signature } = req.body as {
        walletAddress?: string;
        nonce?: string;
        signature?: string;
      };
      if (!walletAddress || !nonce || !signature) {
        throw new ValidationError({
          body: 'walletAddress, nonce and signature are required',
        });
      }
      const verified = await authService.verifySiwe(walletAddress, nonce, signature);
      res.json({
        data: { verified, walletAddress: verified },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { walletAddress, username, password, firstName, lastName, email, phone } =
        req.body as {
          walletAddress?: string;
          username?: string;
          password?: string;
          firstName?: string;
          lastName?: string;
          email?: string;
          phone?: string;
        };

      if (!walletAddress || !username || !password || !firstName || !lastName) {
        throw new ValidationError({
          body: 'walletAddress, username, password, firstName and lastName are required',
        });
      }

      const user = await authService.createUser({
        walletAddress, username, password,
        firstName, lastName, email, phone,
        ip: req.ip ?? '0.0.0.0',
      });

      const token = issueToken({
        userId: user.id,
        walletAddress: user.walletAddress,
      });

      res.cookie('pvToken', token, {
        httpOnly: true,
        secure: process.env['NODE_ENV'] === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.status(201).json({
        data: { user, token },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { walletAddress, password } = req.body as {
        walletAddress?: string;
        password?: string;
      };

      if (!walletAddress || !password) {
        throw new ValidationError({
          body: 'walletAddress and password are required',
        });
      }

      const user = await authService.verifyPassword(walletAddress, password);

      const token = issueToken({
        userId: user.id,
        walletAddress: user.walletAddress,
      });

      res.cookie('pvToken', token, {
        httpOnly: true,
        secure: process.env['NODE_ENV'] === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.json({
        data: { user, token },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      res.clearCookie('pvToken');
      res.json({
        data: { success: true },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  async checkUsername(req: Request, res: Response, next: NextFunction) {
    try {
      const username = req.query['username'] as string | undefined;
      if (!username) {
        throw new ValidationError({ username: 'Username is required' });
      }
      const available = await authService.checkUsername(username);
      res.json({
        data: { available },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },
};