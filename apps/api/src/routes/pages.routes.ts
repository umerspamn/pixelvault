import { Router } from 'express';
import { pagesController } from '../controllers/pages.controller.js';
import { tokensController } from '../controllers/tokens.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { assetsController } from '../controllers/assets.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', pagesController.listPages);
router.post('/', pagesController.createPage);
router.get('/:id', pagesController.getPage);
router.put('/:id', pagesController.savePage);
router.delete('/:id', pagesController.deletePage);
router.post('/:id/publish', tokensController.publishPage);
router.post('/:id/download', assetsController.requestDownload);
export { router as pageRoutes };