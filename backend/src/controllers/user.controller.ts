import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { UserService } from '../services/user.service';
import { Role } from '@prisma/client';

export class UserController {
  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // If caller is SUPER_ADMIN, they can see all users. Otherwise, restrict to their company.
      const companyId = req.user?.role === Role.SUPER_ADMIN ? null : req.user?.companyId;
      const users = await UserService.listUsers(companyId);
      return res.status(200).json({ data: users });
    } catch (error) {
      next(error);
    }
  }

  static async get(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = await UserService.getUser(id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.status(200).json({ data: user });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { email, password, role, status, companyId } = req.body;
      if (!email || !role) {
        return res.status(400).json({ message: 'Email and role are required' });
      }

      // HR_ADMIN shouldn't be able to create SUPER_ADMIN or bypass companyId
      if (req.user?.role !== Role.SUPER_ADMIN && role === Role.SUPER_ADMIN) {
         return res.status(403).json({ message: 'Cannot create SUPER_ADMIN user' });
      }
      
      const assignedCompanyId = req.user?.role === Role.SUPER_ADMIN ? companyId : req.user?.companyId;

      const user = await UserService.createUser({
        email,
        password,
        role,
        status,
        companyId: assignedCompanyId,
      });
      return res.status(201).json({ message: 'User created successfully', data: user });
    } catch (error: any) {
      if (error.message === 'Email already in use') {
        return res.status(400).json({ message: error.message });
      }
      next(error);
    }
  }

  static async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { email, password, role, status, companyId } = req.body;

      if (req.user?.role !== Role.SUPER_ADMIN && role === Role.SUPER_ADMIN) {
         return res.status(403).json({ message: 'Cannot assign SUPER_ADMIN role' });
      }

      const assignedCompanyId = req.user?.role === Role.SUPER_ADMIN ? companyId : undefined;

      const user = await UserService.updateUser(id, {
        email,
        password,
        role,
        status,
        companyId: assignedCompanyId,
      });
      return res.status(200).json({ message: 'User updated successfully', data: user });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      // Prevent self-deletion
      if (req.user?.id === id) {
         return res.status(400).json({ message: 'Cannot delete your own account' });
      }
      await UserService.deleteUser(id);
      return res.status(200).json({ message: 'User deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
export default UserController;
