import { Router } from 'express';
import { AssetController } from '../controllers/asset.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', AssetController.list);
router.post('/', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), AssetController.create);
router.post('/:id/assign', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), AssetController.assign);
router.post('/return', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), AssetController.return);
router.delete('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), AssetController.delete);

export default router;
