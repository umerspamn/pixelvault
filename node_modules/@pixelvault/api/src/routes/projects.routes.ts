 import { Router } from 'express';
import { projectsController } from '../controllers/projects.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', projectsController.listProjects);
router.post('/', projectsController.createProject);
router.get('/:id', projectsController.getProject);
router.post('/:id/pages', projectsController.addPage);
router.delete('/:id', projectsController.deleteProject);

export { router as projectRoutes };
