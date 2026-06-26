import { Router } from 'express';
import { PositionController } from '../controllers/position.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', PositionController.list);
router.post('/', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), PositionController.create);
router.put('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), PositionController.update);
router.delete('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), PositionController.delete);

export default router;
