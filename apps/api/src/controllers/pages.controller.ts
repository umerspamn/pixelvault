 import type { Request, Response, NextFunction } from 'express';
import { pageRepository } from '../repositories/page.repository.js';
import { NotFoundError, UnauthorizedError, ValidationError } from '../errors/AppError.js';

export const pagesController = {
  // GET /pages
  async listPages(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const pages = await pageRepository.listByUser(req.user.userId);
      res.json({
        data: { pages },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // POST /pages
  async createPage(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const { title, width, height, projectId } = req.body as {
        title?: string;
        width?: number;
        height?: number;
        projectId?: string;
      };

      if (!title || !width || !height) {
        throw new ValidationError({
          body: 'title, width and height are required',
        });
      }

      const page = await pageRepository.create({
        userId: req.user.userId,
        title,
        canvasWidth: width,
        canvasHeight: height,
        projectId,
      });

      res.status(201).json({
        data: { page },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // GET /pages/:id
  async getPage(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const page = await pageRepository.getById(req.params['id'] ?? '');
      if (!page) throw new NotFoundError('Page not found');

      // Only owner can access canvas JSON for now
      // Phase 7 will add license tier checks here
      if (page.userId !== req.user.userId) {
        throw new UnauthorizedError('You do not have access to this page');
      }

      res.json({
        data: { page },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // PUT /pages/:id
  async savePage(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const { canvasJson, title } = req.body as {
        canvasJson?: unknown;
        title?: string;
      };

      if (!canvasJson) {
        throw new ValidationError({ body: 'canvasJson is required' });
      }

      const page = await pageRepository.getById(req.params['id'] ?? '');
      if (!page) throw new NotFoundError('Page not found');
      if (page.userId !== req.user.userId) {
        throw new UnauthorizedError('You do not own this page');
      }

      const updated = await pageRepository.updateCanvas(
        req.params['id'] ?? '',
        canvasJson,
        title
      );

      res.json({
        data: { page: updated },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // DELETE /pages/:id
  async deletePage(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const page = await pageRepository.getById(req.params['id'] ?? '');
      if (!page) throw new NotFoundError('Page not found');
      if (page.userId !== req.user.userId) {
        throw new UnauthorizedError('You do not own this page');
      }

      await pageRepository.softDelete(req.params['id'] ?? '');

      res.json({
        data: { success: true },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },
};
