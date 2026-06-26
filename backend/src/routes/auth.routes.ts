import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';

import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.post('/login', AuthController.login);
router.post('/2fa/verify', AuthController.verify2FA);
router.post('/refresh', AuthController.refresh);
router.post('/logout', AuthController.logout);
router.post('/setup-admin', AuthController.setupAdmin);

router.post('/2fa/enable', authenticate, AuthController.enable2FA);
router.post('/2fa/disable', authenticate, AuthController.disable2FA);

export default router;
