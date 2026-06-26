import { Router } from 'express';
import { AttendanceController } from '../controllers/attendance.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.post('/check-in', AttendanceController.checkIn);
router.post('/check-out', AttendanceController.checkOut);
router.get('/today', AttendanceController.getToday);
router.get('/logs', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN, Role.MANAGER]), AttendanceController.list);
router.post('/corrections', AttendanceController.requestCorrection);
router.put('/logs/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN, Role.MANAGER]), AttendanceController.updateLog);
router.put('/corrections/:id/approve', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN, Role.MANAGER]), AttendanceController.approveCorrection);

export default router;
