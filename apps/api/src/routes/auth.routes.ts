import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { authLimiter } from '../middleware/rateLimiter.middleware.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authLimiter);

router.get('/nonce', authController.getNonce);
router.post('/verify', authController.verify);
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/username-check', authController.checkUsername);
router.post('/logout', authenticate, authController.logout);

export { router as authRoutes };