import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AttendanceService } from '../services/attendance.service';
import { checkInSchema } from '../validation/schemas';
import prisma from '../config/db';
import { AttendanceStatus, ApprovalStatus } from '@prisma/client';

export class AttendanceController {
  static async checkIn(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { workMode, gpsCoordinates } = checkInSchema.parse(req.body);
      const ipAddress = req.ip;

      const employee = await prisma.employee.findUnique({
        where: { userId: req.user?.id },
      });

      if (!employee) {
        return res.status(404).json({ message: 'Employee profile not found' });
      }

      const log = await AttendanceService.checkIn(employee.id, workMode, ipAddress, gpsCoordinates);
      return res.status(201).json({
        message: 'Check-in registered successfully',
        data: log,
      });
    } catch (error) {
      next(error);
    }
  }

  static async checkOut(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const ipAddress = req.ip;

      const employee = await prisma.employee.findUnique({
        where: { userId: req.user?.id },
      });

      if (!employee) {
        return res.status(404).json({ message: 'Employee profile not found' });
      }

      const log = await AttendanceService.checkOut(employee.id, ipAddress);
      return res.status(200).json({
        message: 'Check-out registered successfully',
        data: log,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getToday(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const employee = await prisma.employee.findUnique({
        where: { userId: req.user?.id },
      });

      if (!employee) {
        return res.status(200).json({ data: null, message: 'No employee profile' });
      }

      const log = await AttendanceService.getTodayStatus(employee.id);
      return res.status(200).json({ data: log });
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
        branchId: req.query.branchId as string,
        departmentId: req.query.departmentId as string,
        startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
        status: req.query.status as AttendanceStatus,
      };

      const logs = await AttendanceService.listLogs(companyId, filters);
      return res.status(200).json({ data: logs });
    } catch (error) {
      next(error);
    }
  }

  static async requestCorrection(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const employee = await prisma.employee.findUnique({
        where: { userId: req.user?.id },
      });

      if (!employee) {
        return res.status(404).json({ message: 'Employee profile not found' });
      }

      const correction = await AttendanceService.requestCorrection(employee.id, req.body);
      return res.status(201).json({
        message: 'Correction request submitted successfully',
        data: correction,
      });
    } catch (error) {
      next(error);
    }
  }

  static async approveCorrection(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;

      const employee = await prisma.employee.findUnique({
        where: { userId: req.user?.id },
      });

      if (!employee) {
        return res.status(404).json({ message: 'Approver profile not found' });
      }

      const updatedRequest = await AttendanceService.approveCorrection(
        employee.id,
        id,
        { status: status as ApprovalStatus, notes }
      );

      return res.status(200).json({
        message: `Correction request ${status.toLowerCase()} successfully`,
        data: updatedRequest,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateLog(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { checkIn, checkOut, status, lateMinutes, overtimeMinutes } = req.body;

      const updatedLog = await AttendanceService.updateLog(id, {
        checkIn: checkIn ? new Date(checkIn) : undefined,
        checkOut: checkOut ? new Date(checkOut) : undefined,
        status,
        lateMinutes: lateMinutes !== undefined ? Number(lateMinutes) : undefined,
        overtimeMinutes: overtimeMinutes !== undefined ? Number(overtimeMinutes) : undefined,
      });

      return res.status(200).json({
        message: 'Attendance log updated successfully',
        data: updatedLog,
      });
    } catch (error) {
      next(error);
    }
  }
}
export default AttendanceController;
