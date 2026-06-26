import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import prisma from '../config/db';

export class ReportController {
  static async getDashboardSummary(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required' }); }

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [totalEmployees, presentToday, pendingLeaves, openJobs, payrollSum] = await Promise.all([
        // 1. Total employees
        prisma.employee.count({
          where: { department: { companyId }, status: 'ACTIVE' },
        }),
        // 2. Present today
        prisma.attendanceLog.count({
          where: {
            employee: { department: { companyId } },
            checkIn: { gte: today },
          },
        }),
        // 3. Pending leave requests
        prisma.leaveRequest.count({
          where: {
            employee: { department: { companyId } },
            status: 'PENDING',
          },
        }),
        // 4. Open jobs
        prisma.job.count({
          where: { companyId, status: 'OPEN' },
        }),
        // 5. Total base payroll for company (monthly estimate)
        prisma.employee.aggregate({
          where: { department: { companyId }, status: 'ACTIVE' },
          _sum: { baseSalary: true },
        }),
      ]);

      return res.status(200).json({
        data: {
          totalEmployees,
          presentToday,
          pendingLeaves,
          openJobs,
          monthlyPayrollSum: Number(payrollSum._sum.baseSalary || 0),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async exportEmployeeReport(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required' }); }

      const employees = await prisma.employee.findMany({
        where: { department: { companyId } },
        include: { department: true, position: true },
      });

      // Map to CSV format
      let csvContent = 'EmployeeCode,FirstName,LastName,Email,Department,Position,Status,HireDate\n';
      employees.forEach((emp) => {
        csvContent += `"${emp.employeeCode}","${emp.firstName}","${emp.lastName}","${emp.email}","${emp.department.name}","${emp.position.name}","${emp.status}","${emp.hireDate.toISOString()}"\n`;
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="employee_report.csv"');
      return res.status(200).send(csvContent);
    } catch (error) {
      next(error);
    }
  }

  static async getAuditLogs(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      const where = req.user?.role === 'SUPER_ADMIN' ? {} : { companyId };

      const logs = await prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: { email: true, role: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });

      return res.status(200).json({ data: logs });
    } catch (error) {
      next(error);
    }
  }
}
export default ReportController;
