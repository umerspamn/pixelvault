 import { Router } from 'express';
import { assetsController } from '../controllers/assets.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { assetLimiter } from '../middleware/rateLimiter.middleware.js';

const router = Router();

// Rate limited 30/min — preview is public
router.get('/preview/:pageId', assetLimiter, assetsController.servePreview);

// Clean asset requires JWT + tier >= 2
router.get('/clean/:pageId', authenticate, assetsController.serveClean);

// Single-use download token consumption — public but token is the auth
router.get('/download/:token', assetsController.consumeDownload);

export { router as assetRoutes };
