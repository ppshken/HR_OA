import prisma from '../config/db';
import { PayrollStatus } from '@prisma/client';

export class PayrollService {
  private static calculateTax(annualIncome: number): number {
    // Progressive Tax Brackets (Annual)
    // 0 - 150k: 0%
    // 150k - 300k: 5%
    // 300k - 500k: 10%
    // 500k - 750k: 15%
    // > 750k: 20%
    let tax = 0;
    let taxable = annualIncome;

    if (taxable > 750000) {
      tax += (taxable - 750000) * 0.20;
      taxable = 750000;
    }
    if (taxable > 500000) {
      tax += (taxable - 500000) * 0.15;
      taxable = 500000;
    }
    if (taxable > 300000) {
      tax += (taxable - 300000) * 0.10;
      taxable = 300000;
    }
    if (taxable > 150000) {
      tax += (taxable - 150000) * 0.05;
    }

    return tax;
  }

  static async calculatePayroll(
    companyId: string,
    employeeId: string,
    payPeriodStart: Date,
    payPeriodEnd: Date,
    allowancesInput: Array<{ name: string; amount: number }> = [],
    deductionsInput: Array<{ name: string; amount: number }> = []
  ) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) throw new Error('Employee profile not found');

    const baseSalary = Number(employee.baseSalary);

    // Calculate Social Security (5% up to max base of 15000)
    const ssBase = Math.min(baseSalary, 15000);
    const socialSecurityAmount = ssBase * 0.05;

    // Calculate progressive income tax
    const annualIncome = baseSalary * 12;
    const annualTax = this.calculateTax(annualIncome);
    const taxAmount = annualTax / 12;

    // Aggregate allowances & deductions
    const totalAllowances = allowancesInput.reduce((sum, item) => sum + item.amount, 0);
    const totalDeductions = deductionsInput.reduce((sum, item) => sum + item.amount, 0);

    const netSalary = baseSalary + totalAllowances - totalDeductions - socialSecurityAmount - taxAmount;

    return await prisma.$transaction(async (tx) => {
      // 1. Create payroll record
      const payroll = await tx.payroll.create({
        data: {
          companyId,
          employeeId,
          payPeriodStart,
          payPeriodEnd,
          baseSalary,
          totalAllowances,
          totalDeductions,
          socialSecurityAmount,
          taxAmount,
          netSalary,
          status: PayrollStatus.DRAFT,
        },
      });

      // 2. Insert line items
      const itemsData = [
        ...allowancesInput.map((a) => ({ payrollId: payroll.id, type: 'ALLOWANCE', name: a.name, amount: a.amount })),
        ...deductionsInput.map((d) => ({ payrollId: payroll.id, type: 'DEDUCTION', name: d.name, amount: d.amount })),
        { payrollId: payroll.id, type: 'DEDUCTION', name: 'Social Security', amount: socialSecurityAmount },
        { payrollId: payroll.id, type: 'DEDUCTION', name: 'Income Tax', amount: taxAmount },
      ];

      await tx.payrollItem.createMany({
        data: itemsData,
      });

      return payroll;
    });
  }

  static async getPayslip(payrollId: string) {
    const payroll = await prisma.payroll.findUnique({
      where: { id: payrollId },
      include: {
        employee: {
          select: {
            employeeCode: true,
            firstName: true,
            lastName: true,
            email: true,
            department: { select: { name: true } },
            position: { select: { name: true } },
          },
        },
        items: true,
      },
    });

    if (!payroll) throw new Error('Payroll record not found');
    return payroll;
  }

  static async processRun(companyId: string, start: Date, end: Date) {
    // Generate payroll drafts for all active employees
    const employees = await prisma.employee.findMany({
      where: { department: { companyId },
        status: { in: ['ACTIVE', 'PROBATION'] },
      },
    });

    const payrolls = [];
    for (const emp of employees) {
      try {
        const pr = await this.calculatePayroll(companyId, emp.id, start, end);
        payrolls.push(pr);
      } catch (err) {
        console.error(`Failed to process payroll for employee: ${emp.id}`, err);
      }
    }

    return payrolls;
  }
}
export default PayrollService;
