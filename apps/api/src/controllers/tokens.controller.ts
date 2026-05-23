 import type { Request, Response, NextFunction } from 'express';
import { publishService } from '../services/publish.service.js';
import { tokenRepository } from '../repositories/token.repository.js';
import { NotFoundError, UnauthorizedError, ValidationError } from '../errors/AppError.js';
import type { BehavioralSummary } from '@pixelvault/shared';

export const tokensController = {
  // POST /pages/:id/publish
  async publishPage(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const pageId = req.params['id'] ?? '';
      const { behavioralSummary } = req.body as {
        behavioralSummary?: BehavioralSummary;
      };

      if (!behavioralSummary) {
        throw new ValidationError({
          behavioralSummary: 'Behavioral summary is required',
        });
      }

      const result = await publishService.publish(
        pageId,
        req.user.userId,
        behavioralSummary
      );

      res.json({
        data: {
          token: result.token,
          humanVerified: result.humanVerified,
          message: result.humanVerified
            ? '🎨 Human-Made badge awarded!'
            : 'Published — pending human verification review',
        },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // GET /tokens/:tokenId
  async getCertificate(req: Request, res: Response, next: NextFunction) {
    try {
      const tokenId = req.params['tokenId'] ?? '';
      const token = await tokenRepository.findByTokenId(tokenId);

      if (!token) throw new NotFoundError('Token not found');

      res.json({
        data: { token },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // GET /tokens/page/:pageId
  async getTokenByPage(req: Request, res: Response, next: NextFunction) {
    try {
      const pageId = req.params['pageId'] ?? '';
      const token = await tokenRepository.findByPageId(pageId);

      if (!token) throw new NotFoundError('No token found for this page');

      res.json({
        data: { token },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },
};
