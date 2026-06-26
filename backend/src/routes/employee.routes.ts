import { Router } from 'express';
import { EmployeeController } from '../controllers/employee.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN, Role.MANAGER]), EmployeeController.list);
router.post('/', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), EmployeeController.create);
router.get('/departments', EmployeeController.listDepartments);
router.get('/positions', EmployeeController.listPositions);
router.get('/:id', EmployeeController.get);
router.put('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), EmployeeController.update);
router.delete('/:id', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), EmployeeController.delete);
router.post('/:id/documents', requireRole([Role.SUPER_ADMIN, Role.HR_ADMIN]), EmployeeController.addDocument);
router.post('/:id/contacts', EmployeeController.addEmergencyContact);

export default router;
