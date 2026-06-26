import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AssetService } from '../services/asset.service';
import { AssetType } from '@prisma/client';

export class AssetController {
  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') return res.status(400).json({ message: 'Company context required' });

      const assets = await AssetService.listAssets(companyId);
      return res.status(200).json({ data: assets });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') return res.status(400).json({ message: 'Company context required' });

      const { name, type, serialNumber } = req.body;
      if (!name || !type || !serialNumber) {
        return res.status(400).json({ message: 'Missing name, type, or serialNumber' });
      }

      const asset = await AssetService.createAsset(companyId, {
        name,
        type: type as AssetType,
        serialNumber,
      });

      return res.status(201).json({ message: 'Asset created successfully', data: asset });
    } catch (error) {
      next(error);
    }
  }

  static async assign(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params; // assetId
      const { employeeId, notes } = req.body;
      if (!employeeId) return res.status(400).json({ message: 'employeeId is required' });

      const assignment = await AssetService.assignAsset(id, employeeId, notes);
      return res.status(201).json({ message: 'Asset assigned successfully', data: assignment });
    } catch (error) {
      next(error);
    }
  }

  static async return(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { assignmentId } = req.body;
      if (!assignmentId) return res.status(400).json({ message: 'assignmentId is required' });

      const assignment = await AssetService.returnAsset(assignmentId, req.body.notes);
      return res.status(200).json({ message: 'Asset returned successfully', data: assignment });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await AssetService.deleteAsset(id);
      return res.status(200).json({ message: 'Asset deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
export default AssetController;
