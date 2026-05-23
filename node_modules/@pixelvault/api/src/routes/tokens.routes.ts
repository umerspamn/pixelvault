 import { Router } from 'express';
import { tokensController } from '../controllers/tokens.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// Public — anyone can view a token certificate
router.get('/:tokenId', tokensController.getCertificate);
router.get('/page/:pageId', tokensController.getTokenByPage);

export { router as tokenRoutes };
