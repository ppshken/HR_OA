import { Router } from 'express';
import { TrainingController } from '../controllers/training.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', TrainingController.list);
router.post('/', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), TrainingController.create);
router.post('/:id/enroll', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN, Role.MANAGER]), TrainingController.enroll);
router.put('/enrollments/:enrollmentId', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN, Role.MANAGER]), TrainingController.updateProgress);
router.delete('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), TrainingController.delete);

export default router;
