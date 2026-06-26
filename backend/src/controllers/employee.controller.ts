import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { EmployeeService } from '../services/employee.service';
import { createEmployeeSchema, updateEmployeeSchema } from '../validation/schemas';
import { EmployeeStatus } from '@prisma/client';

export class EmployeeController {
  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required to create employees' }); }

      const inputData = createEmployeeSchema.parse(req.body);
      const employee = await EmployeeService.createEmployee(companyId, inputData);

      return res.status(201).json({
        message: 'Employee profile created successfully',
        data: employee,
      });
    } catch (error) {
      next(error);
    }
  }

  static async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const inputData = updateEmployeeSchema.parse(req.body);
      const employee = await EmployeeService.updateEmployee(id, inputData);

      return res.status(200).json({
        message: 'Employee profile updated successfully',
        data: employee,
      });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await EmployeeService.deleteEmployee(id);
      return res.status(200).json({ message: 'Employee deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async get(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const employee = await EmployeeService.getEmployeeById(id);
      return res.status(200).json({ data: employee });
    } catch (error) {
      next(error);
    }
  }

  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required' }); }

      const filters = {
        search: req.query.search as string,
        departmentId: req.query.departmentId as string,
        positionId: req.query.positionId as string,
        status: req.query.status as EmployeeStatus,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 10,
      };

      const result = await EmployeeService.listEmployees(companyId, filters);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async addDocument(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { name, fileUrl, fileType } = req.body;

      if (!name || !fileUrl || !fileType) {
        return res.status(400).json({ message: 'Missing document requirements' });
      }

      const document = await EmployeeService.addDocument(id, name, fileUrl, fileType);
      return res.status(201).json({
        message: 'Document uploaded successfully',
        data: document,
      });
    } catch (error) {
      next(error);
    }
  }

  static async addEmergencyContact(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const contactData = req.body;

      const contact = await EmployeeService.addEmergencyContact(id, contactData);
      return res.status(201).json({
        message: 'Emergency contact added successfully',
        data: contact,
      });
    } catch (error) {
      next(error);
    }
  }

  static async listDepartments(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required' }); }
      const departments = await EmployeeService.listDepartments(companyId);
      return res.status(200).json({ data: departments });
    } catch (error) {
      next(error);
    }
  }

  static async listPositions(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required' }); }
      const positions = await EmployeeService.listPositions(companyId);
      return res.status(200).json({ data: positions });
    } catch (error) {
      next(error);
    }
  }
}
export default EmployeeController;
