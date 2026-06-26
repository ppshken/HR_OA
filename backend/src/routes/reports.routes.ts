import { Router } from 'express';
import { ReportController } from '../controllers/report.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/dashboard', ReportController.getDashboardSummary);
router.get('/export/employees', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), ReportController.exportEmployeeReport);
router.get('/audit-logs', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), ReportController.getAuditLogs);

export default router;
