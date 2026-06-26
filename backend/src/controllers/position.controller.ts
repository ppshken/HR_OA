import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { PositionService } from '../services/position.service';

export class PositionController {
  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') {
        return res.status(400).json({ message: 'Company context required' });
      }

      const positions = await PositionService.listPositions(companyId);
      return res.status(200).json({ data: positions });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body.companyId;
      if (!companyId) {
        return res.status(400).json({ message: 'Company context required. Please select a company.' });
      }

      const { name, departmentId, grade, salaryRangeMin, salaryRangeMax } = req.body;
      if (!name || !departmentId) {
        return res.status(400).json({ message: 'Name and departmentId are required' });
      }

      const position = await PositionService.createPosition(companyId, {
        name,
        departmentId,
        grade,
        salaryRangeMin: salaryRangeMin ? Number(salaryRangeMin) : undefined,
        salaryRangeMax: salaryRangeMax ? Number(salaryRangeMax) : undefined,
      });
      return res.status(201).json({ message: 'Position created successfully', data: position });
    } catch (error) {
      next(error);
    }
  }

  static async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { name, departmentId, grade, salaryRangeMin, salaryRangeMax } = req.body;

      const position = await PositionService.updatePosition(id, {
        name,
        departmentId,
        grade,
        salaryRangeMin: salaryRangeMin !== undefined ? (salaryRangeMin ? Number(salaryRangeMin) : undefined) : undefined,
        salaryRangeMax: salaryRangeMax !== undefined ? (salaryRangeMax ? Number(salaryRangeMax) : undefined) : undefined,
      });
      return res.status(200).json({ message: 'Position updated successfully', data: position });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await PositionService.deletePosition(id);
      return res.status(200).json({ message: 'Position deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
export default PositionController;
