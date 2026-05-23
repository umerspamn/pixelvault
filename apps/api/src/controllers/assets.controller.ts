 import type { Request, Response, NextFunction } from 'express';
import { assetService } from '../services/asset.service.js';
import { downloadService } from '../services/download.service.js';
import { licenseService } from '../services/license.service.js';
import { pageRepository } from '../repositories/page.repository.js';
import { tokenRepository } from '../repositories/token.repository.js';
import {
  NotFoundError,
  UnauthorizedError,
  InsufficientTierError,
  DownloadUsedError,
} from '../errors/AppError.js';
import { getR2Client, getBucketName } from '../lib/r2.js';
import { GetObjectCommand } from '@aws-sdk/client-s3';

export const assetsController = {
  // GET /assets/preview/:pageId
  // Public — returns watermarked URL, rate limited 30/min
  async servePreview(req: Request, res: Response, next: NextFunction) {
    try {
      const pageId = req.params['pageId'] ?? '';
      const page = await pageRepository.getById(pageId);
      if (!page) throw new NotFoundError('Page not found');

      // Check if user has tier >= 2 license
      let useClean = false;
      if (req.user) {
        const tier = await licenseService.getUserTier(req.user.userId, pageId);
        useClean = tier >= 2;
      }

      const url = useClean
        ? await assetService.getCleanUrl(pageId)
        : await assetService.getWatermarkedUrl(pageId);

      res.json({
        data: { url },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // GET /assets/clean/:pageId
  // JWT required, tier >= 2
  async serveClean(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const pageId = req.params['pageId'] ?? '';
      const page = await pageRepository.getById(pageId);
      if (!page) throw new NotFoundError('Page not found');

      // Check creator first — always has access
      const token = await tokenRepository.findByPageId(pageId);
      const isCreator = token?.creatorId === req.user.userId;

      if (!isCreator) {
        const tier = await licenseService.getUserTier(req.user.userId, pageId);
        if (tier < 2) throw new InsufficientTierError(2, tier);
      }

      const url = await assetService.getCleanUrl(pageId);

      res.json({
        data: { url },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // POST /pages/:id/download
  // JWT required, tier >= 2 (PNG) or tier >= 4 (ZIP)
  async requestDownload(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const pageId = req.params['id'] ?? '';
      const { format } = req.body as { format?: 'png' | 'zip' };

      if (!format || !['png', 'zip'].includes(format)) {
        throw new NotFoundError('format must be png or zip');
      }

      const page = await pageRepository.getById(pageId);
      if (!page) throw new NotFoundError('Page not found');

      // Check creator first
      const token = await tokenRepository.findByPageId(pageId);
      const isCreator = token?.creatorId === req.user.userId;

      if (!isCreator) {
        const tier = await licenseService.getUserTier(req.user.userId, pageId);
        const requiredTier = format === 'zip' ? 4 : 2;
        if (tier < requiredTier) throw new InsufficientTierError(requiredTier, tier);
      }

      const downloadToken = await downloadService.generateToken(
        req.user.userId,
        pageId,
        format
      );

      const url = downloadService.buildDownloadUrl(downloadToken);

      res.json({
        data: { url, token: downloadToken },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // GET /assets/download/:token
  // Single-use download token — streams file from R2
  async consumeDownload(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.params['token'] ?? '';

      // Consume token BEFORE streaming — prevents reuse
      const meta = await downloadService.consumeToken(token);

      const key = `designs/${meta.pageId}/clean.png`;
      const client = getR2Client();
      const bucket = getBucketName();

      const command = new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      });

      const object = await client.send(command);

      if (!object.Body) {
        throw new NotFoundError('Asset not found in storage');
      }

      res.setHeader('Content-Type', 'image/png');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="pixelvault-${meta.pageId}.png"`
      );

      // Stream the file directly to response
      const stream = object.Body as NodeJS.ReadableStream;
      stream.pipe(res);
    } catch (err) {
      if (err instanceof DownloadUsedError) {
        res.status(410).json({
          error: 'Download link has already been used or expired',
          code: 'DOWNLOAD_USED',
          requestId: req.headers['x-request-id'],
        });
        return;
      }
      next(err);
    }
  },
};
