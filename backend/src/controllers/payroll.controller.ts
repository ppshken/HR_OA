import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { PayrollService } from '../services/payroll.service';
import { generatePayrollSchema } from '../validation/schemas';
import prisma from '../config/db';

export class PayrollController {
  static async calculate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required' }); }

      const { employeeId, allowances, deductions, payPeriodStart, payPeriodEnd } = req.body;

      if (!employeeId || !payPeriodStart || !payPeriodEnd) {
        return res.status(400).json({ message: 'Missing payroll requirements' });
      }

      const payroll = await PayrollService.calculatePayroll(
        companyId,
        employeeId,
        new Date(payPeriodStart),
        new Date(payPeriodEnd),
        allowances,
        deductions
      );

      return res.status(201).json({
        message: 'Payroll calculated successfully',
        data: payroll,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getPayslip(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const payslip = await PayrollService.getPayslip(id);

      // Verify that regular employees can only view their own payslips
      if (req.user?.role === 'EMPLOYEE') {
        const employee = await prisma.employee.findUnique({
          where: { userId: req.user.id }
        });
        if (!employee || payslip.employeeId !== employee.id) {
          return res.status(403).json({ message: 'Access denied: Cannot view other employee payslips' });
        }
      }

      return res.status(200).json({ data: payslip });
    } catch (error) {
      next(error);
    }
  }

  static async processRun(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required' }); }

      const { payPeriodStart, payPeriodEnd } = generatePayrollSchema.parse(req.body);

      const payrolls = await PayrollService.processRun(
        companyId,
        payPeriodStart,
        payPeriodEnd
      );

      return res.status(201).json({
        message: `Processed payroll runs for ${payrolls.length} active employees`,
        data: payrolls,
      });
    } catch (error) {
      next(error);
    }
  }
}
export default PayrollController;
