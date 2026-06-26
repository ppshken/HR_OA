import { Router } from 'express';
import { BranchController } from '../controllers/branch.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', BranchController.list);
router.post('/', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), BranchController.create);
router.put('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), BranchController.update);
router.delete('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), BranchController.delete);

export default router;
