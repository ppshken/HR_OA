import { Router } from 'express';
import { LeaveController } from '../controllers/leave.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.post('/', LeaveController.createRequest);
router.get('/', LeaveController.list);
router.get('/balances', LeaveController.getBalances);
router.put('/:id/approve', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN, Role.MANAGER]), LeaveController.approveRequest);

export default router;
