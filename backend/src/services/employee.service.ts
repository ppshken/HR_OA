import bcrypt from 'bcryptjs';
import prisma from '../config/db';
import { EmployeeStatus, Role, UserStatus, LeaveTypeCategory } from '@prisma/client';

export class EmployeeService {
  static async createEmployee(companyId: string, data: any) {
    // Generate standard password linked to employee code
    const basePassword = data.password || `Welcome@${data.employeeCode}`;
    const passwordHash = await bcrypt.hash(basePassword, 10);

    return await prisma.$transaction(async (tx) => {
      // 1. Create linked User credentials
      const user = await tx.user.create({
        data: {
          email: data.email,
          passwordHash,
          role: data.role || Role.EMPLOYEE,
          status: UserStatus.ACTIVE,
          companyId,
        },
      });

      // 2. Create the Employee profile record
      const employee = await tx.employee.create({
        data: {
          userId: user.id,
          employeeCode: data.employeeCode,
          firstName: data.firstName,
          lastName: data.lastName,
          nickName: data.nickName,
          gender: data.gender,
          birthday: new Date(data.birthday),
          nationalId: data.nationalId,
          email: data.email,
          phone: data.phone,
          address: data.address,
          companyId: data.companyId,
          branchId: data.branchId,
          departmentId: data.departmentId,
          positionId: data.positionId,
          managerId: data.managerId || null,
          hireDate: new Date(data.hireDate),
          probationDate: data.probationDate ? new Date(data.probationDate) : null,
          baseSalary: data.baseSalary,
          status: data.status || EmployeeStatus.PROBATION,
        },
      });

      // 3. Initialize default Leave Balances based on company configuration or standards
      const leaveTypes = await tx.leaveType.findMany({
        where: companyId ? { companyId } : undefined,
      });

      const currentYear = new Date().getFullYear();

      // If no company leave types exist, create standard defaults
      let companyLeaveTypes = leaveTypes;
      if (leaveTypes.length === 0) {
        const defaults = [
          { category: LeaveTypeCategory.ANNUAL, name: 'Annual Leave', maxDays: 12 },
          { category: LeaveTypeCategory.SICK, name: 'Sick Leave', maxDays: 30 },
          { category: LeaveTypeCategory.PERSONAL, name: 'Personal Leave', maxDays: 6 },
        ];
        
        companyLeaveTypes = [];
        for (const item of defaults) {
          const lt = await tx.leaveType.create({
            data: {
              companyId,
              category: item.category,
              name: item.name,
              maxDays: item.maxDays,
              isPaid: true,
            },
          });
          companyLeaveTypes.push(lt);
        }
      }

      // Allocate balances for the new employee
      for (const lt of companyLeaveTypes) {
        await tx.leaveBalance.create({
          data: {
            employeeId: employee.id,
            leaveTypeId: lt.id,
            balance: lt.maxDays,
            usedDays: 0,
            pendingDays: 0,
            year: currentYear,
          },
        });
      }

      return employee;
    });
  }

  static async updateEmployee(employeeId: string, data: any) {
    return await prisma.$transaction(async (tx) => {
      const employee = await tx.employee.findUnique({
        where: { id: employeeId },
      });
      if (!employee) throw new Error('Employee not found');

      // Update employee fields
      const updatedEmployee = await tx.employee.update({
        where: { id: employeeId },
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          nickName: data.nickName,
          gender: data.gender,
          birthday: data.birthday ? new Date(data.birthday) : undefined,
          nationalId: data.nationalId,
          email: data.email,
          phone: data.phone,
          address: data.address,
          companyId: data.companyId,
          branchId: data.branchId,
          departmentId: data.departmentId,
          positionId: data.positionId,
          managerId: data.managerId !== undefined ? data.managerId : undefined,
          hireDate: data.hireDate ? new Date(data.hireDate) : undefined,
          probationDate: data.probationDate ? new Date(data.probationDate) : undefined,
          baseSalary: data.baseSalary,
          status: data.status,
        },
      });

      // Update User credentials if email or role has changed
      if (employee.userId && (data.email || data.role)) {
        await tx.user.update({
          where: { id: employee.userId },
          data: {
            email: data.email,
            role: data.role,
          },
        });
      }

      return updatedEmployee;
    });
  }

  static async getEmployeeById(employeeId: string) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        user: {
          select: { role: true, status: true },
        },
        department: {
          include: { branch: true },
        },
        position: true,
        manager: {
          select: { id: true, firstName: true, lastName: true },
        },
        documents: true,
        history: true,
        emergencyContacts: true,
        skills: true,
        education: true,
        certifications: true,
        leaveBalances: {
          include: { leaveType: true },
        },
      },
    });

    if (!employee) throw new Error('Employee not found');
    return employee;
  }

  static async listEmployees(companyId?: string, filters: {
      search?: string;
      departmentId?: string;
      positionId?: string;
      status?: EmployeeStatus;
      page?: number;
      limit?: number;
    } = {}) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const skip = (page - 1) * limit;

    const where: any = {
      department: { companyId },
    };

    if (filters.departmentId) {
      where.departmentId = filters.departmentId;
    }

    if (filters.positionId) {
      where.positionId = filters.positionId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.search) {
      where.OR = [
        { firstName: { contains: filters.search } },
        { lastName: { contains: filters.search } },
        { email: { contains: filters.search } },
        { employeeCode: { contains: filters.search } },
      ];
    }

    const [total, data] = await Promise.all([
      prisma.employee.count({ where }),
      prisma.employee.findMany({
        where,
        skip,
        take: limit,
        include: {
          department: true,
          position: true,
          manager: {
            select: { id: true, firstName: true, lastName: true },
          },
        },
        orderBy: { employeeCode: 'asc' },
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async addDocument(employeeId: string, name: string, fileUrl: string, fileType: string) {
    return await prisma.employeeDocument.create({
      data: {
        employeeId,
        name,
        fileUrl,
        fileType,
      },
    });
  }

  static async deleteEmployee(employeeId: string) {
    return await prisma.$transaction(async (tx) => {
      const employee = await tx.employee.findUnique({
        where: { id: employeeId },
      });
      if (!employee) throw new Error('Employee not found');

      // Delete linked records first to avoid FK constraint errors
      await tx.leaveBalance.deleteMany({ where: { employeeId } });
      await tx.leaveRequest.deleteMany({ where: { employeeId } });
      await tx.employeeDocument.deleteMany({ where: { employeeId } });
      await tx.emergencyContact.deleteMany({ where: { employeeId } });

      // Delete employee record
      await tx.employee.delete({ where: { id: employeeId } });

      // Delete linked user account
      if (employee.userId) {
        await tx.user.delete({ where: { id: employee.userId } });
      }

      return { deleted: true };
    });
  }

  static async addEmergencyContact(employeeId: string, contact: any) {
    return await prisma.emergencyContact.create({
      data: {
        employeeId,
        name: contact.name,
        relationship: contact.relationship,
        phone: contact.phone,
        address: contact.address,
      },
    });
  }

  static async listDepartments(companyId?: string) {
    return await prisma.department.findMany({
      where: companyId ? { companyId } : undefined,
      orderBy: { name: 'asc' },
    });
  }

  static async listPositions(companyId?: string) {
    return await prisma.position.findMany({
      where: companyId ? { companyId } : undefined,
      orderBy: { name: 'asc' },
    });
  }
}
export default EmployeeService;
