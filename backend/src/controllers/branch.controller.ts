import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { BranchService } from '../services/branch.service';

export class BranchController {
  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') {
        return res.status(400).json({ message: 'Company context required' });
      }

      const branches = await BranchService.listBranches(companyId);
      return res.status(200).json({ data: branches });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // Allow frontend to pass companyId in body if SUPER_ADMIN
      const companyId = req.user?.companyId || req.body.companyId;
      if (!companyId) {
        return res.status(400).json({ message: 'Company context required. Please select a company.' });
      }

      const { name, address, phone, latitude, longitude, radius } = req.body;
      if (!name || !address) {
        return res.status(400).json({ message: 'Name and address are required' });
      }

      const branch = await BranchService.createBranch(companyId, {
        name,
        address,
        phone,
        latitude: latitude !== undefined && latitude !== '' ? Number(latitude) : undefined,
        longitude: longitude !== undefined && longitude !== '' ? Number(longitude) : undefined,
        radius: radius !== undefined && radius !== '' ? Number(radius) : undefined,
      });
      return res.status(201).json({ message: 'Branch created successfully', data: branch });
    } catch (error) {
      next(error);
    }
  }

  static async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { name, address, phone, latitude, longitude, radius } = req.body;

      const branch = await BranchService.updateBranch(id, {
        name,
        address,
        phone,
        latitude: latitude !== undefined ? (latitude !== '' && latitude !== null ? Number(latitude) : null) : undefined,
        longitude: longitude !== undefined ? (longitude !== '' && longitude !== null ? Number(longitude) : null) : undefined,
        radius: radius !== undefined && radius !== '' ? Number(radius) : undefined,
      });
      return res.status(200).json({ message: 'Branch updated successfully', data: branch });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await BranchService.deleteBranch(id);
      return res.status(200).json({ message: 'Branch deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
export default BranchController;
