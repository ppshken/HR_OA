import { Router } from 'express';
import authRoutes from './auth.routes';
import employeeRoutes from './employee.routes';
import attendanceRoutes from './attendance.routes';
import leaveRoutes from './leave.routes';
import payrollRoutes from './payroll.routes';
import recruitmentRoutes from './recruitment.routes';
import reportsRoutes from './reports.routes';
import assetRoutes from './asset.routes';
import trainingRoutes from './training.routes';
import announcementRoutes from './announcement.routes';
import notificationRoutes from './notification.routes';
import branchRoutes from './branch.routes';
import departmentRoutes from './department.routes';
import positionRoutes from './position.routes';
import companyRoutes from './company.routes';
import userRoutes from './user.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/companies', companyRoutes);
router.use('/employees', employeeRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/leaves', leaveRoutes);
router.use('/payroll', payrollRoutes);
router.use('/recruitment', recruitmentRoutes);
router.use('/reports', reportsRoutes);
router.use('/assets', assetRoutes);
router.use('/training', trainingRoutes);
router.use('/announcements', announcementRoutes);
router.use('/notifications', notificationRoutes);
router.use('/branches', branchRoutes);
router.use('/departments', departmentRoutes);
router.use('/positions', positionRoutes);

export default router;
