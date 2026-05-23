import { Router } from 'express';
import { marketplaceController } from '../controllers/marketplace.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// Static routes MUST come before dynamic /:listingId routes
router.get('/', marketplaceController.browse);
router.post('/list', authenticate, marketplaceController.createListing);
router.delete('/list/:id', authenticate, marketplaceController.cancelListing);
router.get('/user/transactions', authenticate, marketplaceController.getTransactions);
router.post('/credits/add', authenticate, marketplaceController.addCredits);

// Dynamic routes last
router.get('/:listingId', marketplaceController.getListing);
router.post('/:listingId/buy', authenticate, marketplaceController.purchase);

export { router as marketplaceRoutes };