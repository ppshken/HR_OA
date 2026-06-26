import { Router } from 'express';
import { CompanyController } from '../controllers/company.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', requireRole([Role.SUPER_ADMIN]), CompanyController.list);
router.get('/:id', requireRole([Role.SUPER_ADMIN]), CompanyController.get);
router.post('/', requireRole([Role.SUPER_ADMIN]), CompanyController.create);
router.put('/:id', requireRole([Role.SUPER_ADMIN]), CompanyController.update);
router.delete('/:id', requireRole([Role.SUPER_ADMIN]), CompanyController.delete);

export default router;
