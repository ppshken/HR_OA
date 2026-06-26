import { Router } from 'express';
import { DepartmentController } from '../controllers/department.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', DepartmentController.list);
router.post('/', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), DepartmentController.create);
router.put('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), DepartmentController.update);
router.delete('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), DepartmentController.delete);

export default router;
