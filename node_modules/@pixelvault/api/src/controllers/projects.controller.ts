 import type { Request, Response, NextFunction } from 'express';
import { projectRepository } from '../repositories/project.repository.js';
import { pageRepository } from '../repositories/page.repository.js';
import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../errors/AppError.js';

export const projectsController = {
  // GET /projects
  async listProjects(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const projects = await projectRepository.listByUser(req.user.userId);
      res.json({
        data: { projects },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // POST /projects
  async createProject(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const { title, description } = req.body as {
        title?: string;
        description?: string;
      };

      if (!title) {
        throw new ValidationError({ title: 'Title is required' });
      }

      const project = await projectRepository.create({
        userId: req.user.userId,
        title,
        description,
      });

      // Create first page automatically
      const firstPage = await pageRepository.create({
        userId: req.user.userId,
        title: 'Page 1',
        canvasWidth: 1280,
        canvasHeight: 720,
        projectId: project.id,
      });

      await projectRepository.addPage(project.id);

      res.status(201).json({
        data: { project, firstPage },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // GET /projects/:id
  async getProject(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const project = await projectRepository.getById(req.params['id'] ?? '');
      if (!project) throw new NotFoundError('Project not found');
      if (project.userId !== req.user.userId) {
        throw new UnauthorizedError('You do not own this project');
      }

      res.json({
        data: { project },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // POST /projects/:id/pages
  async addPage(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const projectId = req.params['id'] ?? '';
      const project = await projectRepository.getById(projectId);
      if (!project) throw new NotFoundError('Project not found');
      if (project.userId !== req.user.userId) {
        throw new UnauthorizedError('You do not own this project');
      }

      // Max 20 pages per project per spec
      if (project.pageCount >= 20) {
        throw new ValidationError({
          pages: 'Maximum 20 pages per project',
        });
      }

      const { title } = req.body as { title?: string };
      const pageCount = project.pages.length;

      const page = await pageRepository.create({
        userId: req.user.userId,
        title: title ?? `Page ${pageCount + 1}`,
        canvasWidth: 1280,
        canvasHeight: 720,
        projectId,
      });

      await projectRepository.addPage(projectId);

      res.status(201).json({
        data: { page },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },

  // DELETE /projects/:id
  async deleteProject(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();

      const project = await projectRepository.getById(req.params['id'] ?? '');
      if (!project) throw new NotFoundError('Project not found');
      if (project.userId !== req.user.userId) {
        throw new UnauthorizedError('You do not own this project');
      }

      await projectRepository.softDelete(req.params['id'] ?? '');

      res.json({
        data: { success: true },
        requestId: req.headers['x-request-id'],
      });
    } catch (err) {
      next(err);
    }
  },
};
