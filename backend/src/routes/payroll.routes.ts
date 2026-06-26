import { Router } from 'express';
import { PayrollController } from '../controllers/payroll.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.post('/calculate', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), PayrollController.calculate);
router.post('/process-run', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), PayrollController.processRun);
router.get('/payslip/:id', PayrollController.getPayslip);

export default router;
