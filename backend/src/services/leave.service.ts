import prisma from '../config/db';
import { ApprovalStatus, Role } from '@prisma/client';

export class LeaveService {
  private static calculateWorkingDays(startDate: Date, endDate: Date): number {
    let count = 0;
    const curDate = new Date(startDate.getTime());
    while (curDate <= endDate) {
      const dayOfWeek = curDate.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) { // 0 = Sunday, 6 = Saturday
        count++;
      }
      curDate.setDate(curDate.getDate() + 1);
    }
    return count;
  }

  static async requestLeave(employeeId: string, data: any) {
    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);

    if (startDate > endDate) {
      throw new Error('Start date cannot be after end date');
    }

    const requestedDays = data.halfDay ? 0.5 : this.calculateWorkingDays(startDate, endDate);
    if (requestedDays <= 0) {
      throw new Error('Requested leave period does not contain any business working days');
    }

    const currentYear = startDate.getFullYear();

    return await prisma.$transaction(async (tx) => {
      // 1. Get and check leave balance
      const leaveBalance = await tx.leaveBalance.findFirst({
        where: {
          employeeId,
          leaveTypeId: data.leaveTypeId,
          year: currentYear,
        },
        include: { leaveType: true },
      });

      if (!leaveBalance) {
        throw new Error('Leave balance records not initialized for this year');
      }

      const availableBalance = Number(leaveBalance.balance) - Number(leaveBalance.usedDays) - Number(leaveBalance.pendingDays);
      if (availableBalance < requestedDays) {
        throw new Error(`Insufficient leave balance. Requested: ${requestedDays} days, Available: ${availableBalance} days`);
      }

      // 2. Check for date overlaps
      const overlappingRequests = await tx.leaveRequest.findFirst({
        where: {
          employeeId,
          status: { in: [ApprovalStatus.PENDING, ApprovalStatus.APPROVED] },
          OR: [
            {
              startDate: { lte: endDate },
              endDate: { gte: startDate },
            },
          ],
        },
      });

      if (overlappingRequests) {
        throw new Error('You have an active leave request overlapping with this period');
      }

      // 3. Deduct from balance (move to pending)
      await tx.leaveBalance.update({
        where: { id: leaveBalance.id },
        data: {
          pendingDays: Number(leaveBalance.pendingDays) + requestedDays,
        },
      });

      // 4. Create request
      return await tx.leaveRequest.create({
        data: {
          employeeId,
          leaveTypeId: data.leaveTypeId,
          startDate,
          endDate,
          halfDay: data.halfDay || false,
          reason: data.reason,
          attachmentUrl: data.attachmentUrl || null,
          status: ApprovalStatus.PENDING,
          currentApproverRole: Role.MANAGER,
        },
      });
    });
  }

  static async approveLeave(
    requestId: string,
    approverId: string,
    approverRole: Role,
    status: 'APPROVED' | 'REJECTED',
    _notes?: string
  ) {
    return await prisma.$transaction(async (tx) => {
      const request = await tx.leaveRequest.findUnique({
        where: { id: requestId },
        include: { leaveType: true },
      });

      if (!request) throw new Error('Leave request not found');
      if (request.status !== ApprovalStatus.PENDING) {
        throw new Error('Request has already been processed');
      }

      const requestedDays = request.halfDay ? 0.5 : this.calculateWorkingDays(request.startDate, request.endDate);
      const currentYear = request.startDate.getFullYear();

      const balance = await tx.leaveBalance.findFirst({
        where: {
          employeeId: request.employeeId,
          leaveTypeId: request.leaveTypeId,
          year: currentYear,
        },
      });

      if (!balance) throw new Error('Leave balance record not found');

      if (status === 'REJECTED') {
        // Revert pending count
        await tx.leaveBalance.update({
          where: { id: balance.id },
          data: {
            pendingDays: Math.max(0, Number(balance.pendingDays) - requestedDays),
          },
        });

        return await tx.leaveRequest.update({
          where: { id: requestId },
          data: {
            status: ApprovalStatus.REJECTED,
            managerApprovalId: approverRole === Role.MANAGER ? approverId : undefined,
            hrApprovalId: approverRole === Role.HR_ADMIN || approverRole === Role.SUPER_ADMIN ? approverId : undefined,
          },
        });
      }

      // If approved
      if (approverRole === Role.MANAGER) {
        // Manager approved, push to HR review
        return await tx.leaveRequest.update({
          where: { id: requestId },
          data: {
            managerApprovalId: approverId,
            currentApproverRole: Role.HR_ADMIN, // Escalates context
          },
        });
      }

      if (approverRole === Role.HR_ADMIN || approverRole === Role.SUPER_ADMIN) {
        // Final approval step
        await tx.leaveBalance.update({
          where: { id: balance.id },
          data: {
            pendingDays: Math.max(0, Number(balance.pendingDays) - requestedDays),
            usedDays: Number(balance.usedDays) + requestedDays,
          },
        });

        return await tx.leaveRequest.update({
          where: { id: requestId },
          data: {
            status: ApprovalStatus.APPROVED,
            hrApprovalId: approverId,
          },
        });
      }

      throw new Error('Invalid approver role');
    });
  }

  static async listRequests(companyId?: string,
    filters: {
      employeeId?: string;
      approverRole?: Role;
      status?: ApprovalStatus;
    } = {}) {
    const where: any = {
      employee: { department: { companyId } },
    };

    if (filters.employeeId) {
      where.employeeId = filters.employeeId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.approverRole) {
      where.currentApproverRole = filters.approverRole;
      where.status = ApprovalStatus.PENDING;
    }

    return await prisma.leaveRequest.findMany({
      where,
      include: {
        employee: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true },
        },
        leaveType: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
export default LeaveService;
