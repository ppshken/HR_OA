export type Role = 'SUPER_ADMIN' | 'HR_ADMIN' | 'MANAGER' | 'EMPLOYEE';

export interface User {
  id: string;
  email: string;
  role: Role;
  companyId: string | null;
  isTwoFactorEnabled?: boolean;
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
  } | null;
}

export interface Company {
  id: string;
  name: string;
  code: string;
  domain?: string;
  status: string;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  phone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  radius?: number | null;
  companyId?: string;
}

export interface Department {
  id: string;
  name: string;
  branchId: string;
  managerId?: string | null;
  companyId?: string;
}

export interface Position {
  id: string;
  name: string;
  grade?: string;
  companyId?: string;
  departmentId?: string;
}

export interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  nickName?: string;
  gender: string;
  birthday: string;
  nationalId: string;
  email: string;
  phone: string;
  address: string;
  departmentId: string;
  positionId: string;
  managerId?: string | null;
  hireDate: string;
  probationDate?: string | null;
  status: 'ACTIVE' | 'PROBATION' | 'TERMINATED' | 'SUSPENDED';
  baseSalary: number;
  department?: Department;
  position?: Position;
  companyId?: string;
}

export interface AttendanceLog {
  id: string;
  employeeId: string;
  checkIn: string;
  checkOut?: string;
  workMode: 'OFFICE' | 'WFH' | 'FIELD';
  lateMinutes: number;
  overtimeMinutes: number;
  status: 'ON_TIME' | 'LATE' | 'ABSENT' | 'PRESENT';
  employee?: Partial<Employee>;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  currentApproverRole: Role;
  employee?: Partial<Employee>;
  leaveType?: { name: string; isPaid: boolean };
}

export interface LeaveBalance {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  balance: number;
  usedDays: number;
  pendingDays: number;
  year: number;
  leaveType: { name: string; category: string };
}

export interface Payroll {
  id: string;
  employeeId: string;
  payPeriodStart: string;
  payPeriodEnd: string;
  baseSalary: number;
  totalAllowances: number;
  totalDeductions: number;
  netSalary: number;
  taxAmount: number;
  status: 'DRAFT' | 'APPROVED' | 'PAID';
  employee?: Partial<Employee>;
}

export interface Job {
  id: string;
  title: string;
  description: string;
  requirements: string;
  status: string;
  createdAt: string;
  departmentId?: string;
}

export interface Candidate {
  id: string;
  jobId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: 'APPLIED' | 'SCREENING' | 'INTERVIEWING' | 'OFFERED' | 'HIRED' | 'REJECTED';
  resumeUrl: string;
  job?: Job;
}
