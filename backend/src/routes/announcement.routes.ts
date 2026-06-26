import { Router } from 'express';
import { AnnouncementController } from '../controllers/announcement.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', AnnouncementController.list);
router.post('/', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), AnnouncementController.create);
router.delete('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), AnnouncementController.delete);

export default router;
