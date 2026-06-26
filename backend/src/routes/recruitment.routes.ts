import { Router } from 'express';
import { RecruitmentController } from '../controllers/recruitment.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

// Public Routes
router.get('/jobs', RecruitmentController.getJobs);
router.post('/jobs/:jobId/apply', RecruitmentController.applyJob);

// Authenticated Routes
router.use(authenticate);

router.post('/jobs', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN, Role.MANAGER]), RecruitmentController.createJob);
router.get('/candidates', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN, Role.MANAGER]), RecruitmentController.getCandidates);
router.post('/interviews', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN, Role.MANAGER]), RecruitmentController.scheduleInterview);

export default router;
