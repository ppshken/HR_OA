import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { LeaveService } from '../services/leave.service';
import { createLeaveRequestSchema, approveLeaveRequestSchema } from '../validation/schemas';
import prisma from '../config/db';
import { ApprovalStatus, Role } from '@prisma/client';

export class LeaveController {
  static async createRequest(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const employee = await prisma.employee.findUnique({
        where: { userId: req.user?.id },
      });

      if (!employee) {
        return res.status(404).json({ message: 'Employee profile not found' });
      }

      const input = createLeaveRequestSchema.parse(req.body);
      const leaveRequest = await LeaveService.requestLeave(employee.id, input);

      return res.status(201).json({
        message: 'Leave request submitted successfully',
        data: leaveRequest,
      });
    } catch (error) {
      next(error);
    }
  }

  static async approveRequest(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status, notes } = approveLeaveRequestSchema.parse(req.body);

      const employee = await prisma.employee.findUnique({
        where: { userId: req.user?.id },
      });

      if (!employee) {
        return res.status(404).json({ message: 'Approver profile not found' });
      }

      const role = req.user?.role;
      if (!role) return res.status(401).json({ message: 'Unauthorized' });

      const updatedRequest = await LeaveService.approveLeave(id, employee.id, role, status, notes);

      return res.status(200).json({
        message: `Leave request ${status.toLowerCase()} successfully`,
        data: updatedRequest,
      });
    } catch (error) {
      next(error);
    }
  }

  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required' }); }

      const filters = {
        employeeId: req.query.employeeId as string,
        approverRole: req.query.pendingRole as Role,
        status: req.query.status as ApprovalStatus,
      };

      const requests = await LeaveService.listRequests(companyId, filters);
      return res.status(200).json({ data: requests });
    } catch (error) {
      next(error);
    }
  }

  static async getBalances(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const employee = await prisma.employee.findUnique({
        where: { userId: req.user?.id },
      });

      if (!employee) {
        return res.status(200).json({ data: [], message: 'No employee profile' });
      }

      const balances = await prisma.leaveBalance.findMany({
        where: {
          employeeId: employee.id,
          year: new Date().getFullYear(),
        },
        include: { leaveType: true },
      });

      return res.status(200).json({ data: balances });
    } catch (error) {
      next(error);
    }
  }
}
export default LeaveController;
