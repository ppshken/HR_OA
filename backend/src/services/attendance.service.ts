import prisma from '../config/db';
import { WorkMode, AttendanceStatus, ApprovalStatus } from '@prisma/client';

const OFFICE_LAT = 13.7563;
const OFFICE_LNG = 100.5018;
const MAX_RADIUS_METERS = 200; // 200m radius
const OFFICE_START_TIME = '09:00:00'; // 9 AM
const STANDARD_WORK_MINUTES = 480; // 8 hours

export class AttendanceService {
  private static calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000; // Earth radius in meters
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  static async checkIn(
    employeeId: string,
    workMode: WorkMode,
    ipAddress?: string,
    gpsCoordinates?: { latitude: number; longitude: number }
  ) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 1. Prevent duplicate check-in
    const existingLog = await prisma.attendanceLog.findFirst({
      where: {
        employeeId,
        checkIn: { gte: today },
      },
    });

    if (existingLog) {
      throw new Error('Already checked in for today');
    }

    // Fetch employee branch info
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        department: {
          include: {
            branch: true,
          },
        },
      },
    });

    if (!employee) {
      throw new Error('Employee not found');
    }

    const branch = employee.department?.branch;
    let officeLat = OFFICE_LAT;
    let officeLng = OFFICE_LNG;
    let maxRadius = MAX_RADIUS_METERS;

    if (branch && branch.latitude !== null && branch.longitude !== null) {
      officeLat = branch.latitude;
      officeLng = branch.longitude;
      maxRadius = branch.radius;
    }

    // 2. Validate GPS coordinates for office mode
    if (workMode === WorkMode.OFFICE) {
      if (!gpsCoordinates || !gpsCoordinates.latitude || !gpsCoordinates.longitude) {
        throw new Error('GPS coordinates are required for Office check-in');
      }

      const distance = this.calculateDistance(
        gpsCoordinates.latitude,
        gpsCoordinates.longitude,
        officeLat,
        officeLng
      );

      if (distance > maxRadius) {
        throw new Error(`GPS verification failed. Distance is ${Math.round(distance)}m (max limit is ${maxRadius}m)`);
      }
    }

    // 3. Late detection
    const now = new Date();
    const [startHour, startMin, startSec] = OFFICE_START_TIME.split(':').map(Number);
    const startLimit = new Date();
    startLimit.setHours(startHour, startMin, startSec, 0);

    let lateMinutes = 0;
    let status: AttendanceStatus = AttendanceStatus.PRESENT;

    if (now > startLimit) {
      lateMinutes = Math.floor((now.getTime() - startLimit.getTime()) / 60000);
      status = AttendanceStatus.LATE;
    }

    // 4. Save check-in
    return await prisma.attendanceLog.create({
      data: {
        employeeId,
        checkIn: now,
        workMode,
        checkInIp: ipAddress,
        checkInGps: gpsCoordinates ? `${gpsCoordinates.latitude},${gpsCoordinates.longitude}` : null,
        lateMinutes,
        status,
      },
    });
  }

  static async checkOut(employeeId: string, ipAddress?: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 1. Find today's check-in
    const existingLog = await prisma.attendanceLog.findFirst({
      where: {
        employeeId,
        checkIn: { gte: today },
      },
    });

    if (!existingLog) {
      throw new Error('No check-in record found for today');
    }

    if (existingLog.checkOut) {
      throw new Error('Already checked out for today');
    }

    const now = new Date();

    // 2. Overtime calculation
    const workMinutes = Math.floor((now.getTime() - existingLog.checkIn.getTime()) / 60000);
    let overtimeMinutes = 0;
    if (workMinutes > STANDARD_WORK_MINUTES) {
      overtimeMinutes = workMinutes - STANDARD_WORK_MINUTES;
    }

    return await prisma.attendanceLog.update({
      where: { id: existingLog.id },
      data: {
        checkOut: now,
        checkOutIp: ipAddress,
        overtimeMinutes,
      },
    });
  }

  static async getTodayStatus(employeeId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return await prisma.attendanceLog.findFirst({
      where: {
        employeeId,
        checkIn: { gte: today },
      },
    });
  }

  static async listLogs(companyId?: string,
    filters: {
      employeeId?: string;
      branchId?: string;
      departmentId?: string;
      startDate?: Date;
      endDate?: Date;
      status?: AttendanceStatus;
    } = {}) {
    const where: any = {};

    // Build employee filter
    const employeeFilter: any = {};
    if (companyId) {
      employeeFilter.department = { companyId };
    }
    if (filters.branchId) {
      employeeFilter.branchId = filters.branchId;
    }
    if (filters.departmentId) {
      employeeFilter.departmentId = filters.departmentId;
    }
    if (filters.employeeId) {
      where.employeeId = filters.employeeId;
    }
    if (Object.keys(employeeFilter).length > 0) {
      where.employee = employeeFilter;
    }

    if (filters.startDate || filters.endDate) {
      where.checkIn = {};
      if (filters.startDate) where.checkIn.gte = filters.startDate;
      if (filters.endDate) where.checkIn.lte = filters.endDate;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    return await prisma.attendanceLog.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            department: {
              select: { id: true, name: true },
            },
            branch: {
              select: { id: true, name: true },
            },
          },
        },
      },
      orderBy: { checkIn: 'desc' },
    });
  }

  static async requestCorrection(employeeId: string, data: any) {
    return await prisma.attendanceRequest.create({
      data: {
        employeeId,
        logId: data.logId || null,
        requestDate: new Date(data.requestDate),
        requestedCheckIn: new Date(data.requestedCheckIn),
        requestedCheckOut: new Date(data.requestedCheckOut),
        reason: data.reason,
        status: ApprovalStatus.PENDING,
      },
    });
  }

  static async approveCorrection(approverId: string, requestId: string, data: { status: ApprovalStatus; notes?: string }) {
    return await prisma.$transaction(async (tx) => {
      const request = await tx.attendanceRequest.findUnique({
        where: { id: requestId },
      });

      if (!request) throw new Error('Correction request not found');
      if (request.status !== ApprovalStatus.PENDING) {
        throw new Error('Request has already been processed');
      }

      const updatedRequest = await tx.attendanceRequest.update({
        where: { id: requestId },
        data: {
          status: data.status,
          approvedById: approverId,
          approvalNotes: data.notes,
        },
      });

      if (data.status === ApprovalStatus.APPROVED) {
        // Compute standard metrics for updated attendance
        const workMinutes = Math.floor((request.requestedCheckOut.getTime() - request.requestedCheckIn.getTime()) / 60000);
        let overtimeMinutes = 0;
        if (workMinutes > STANDARD_WORK_MINUTES) {
          overtimeMinutes = workMinutes - STANDARD_WORK_MINUTES;
        }

        if (request.logId) {
          // Update existing log
          await tx.attendanceLog.update({
            where: { id: request.logId },
            data: {
              checkIn: request.requestedCheckIn,
              checkOut: request.requestedCheckOut,
              overtimeMinutes,
            },
          });
        } else {
          // Create new log record
          await tx.attendanceLog.create({
            data: {
              employeeId: request.employeeId,
              checkIn: request.requestedCheckIn,
              checkOut: request.requestedCheckOut,
              workMode: WorkMode.OFFICE,
              overtimeMinutes,
              status: AttendanceStatus.PRESENT,
            },
          });
        }
      }

      return updatedRequest;
    });
  }

  static async updateLog(
    logId: string,
    data: {
      checkIn?: Date;
      checkOut?: Date;
      status?: AttendanceStatus;
      lateMinutes?: number;
      overtimeMinutes?: number;
    }
  ) {
    const existingLog = await prisma.attendanceLog.findUnique({
      where: { id: logId },
    });

    if (!existingLog) {
      throw new Error('Attendance log not found');
    }

    return await prisma.attendanceLog.update({
      where: { id: logId },
      data: {
        checkIn: data.checkIn !== undefined ? data.checkIn : undefined,
        checkOut: data.checkOut !== undefined ? data.checkOut : undefined,
        status: data.status !== undefined ? data.status : undefined,
        lateMinutes: data.lateMinutes !== undefined ? data.lateMinutes : undefined,
        overtimeMinutes: data.overtimeMinutes !== undefined ? data.overtimeMinutes : undefined,
      },
    });
  }
}
export default AttendanceService;
