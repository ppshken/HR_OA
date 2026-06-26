import { z } from 'zod';
import { Role, WorkMode, EmployeeStatus } from '@prisma/client';

// Authentication Validation
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const verify2faSchema = z.object({
  code: z.string().length(6, 'TOTP code must be 6 digits'),
  tempToken: z.string(),
});

export const resetPasswordRequestSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string(),
  newPassword: z.string().min(6),
});

// Employee Registration / Creation Validation
export const createEmployeeSchema = z.object({
  employeeCode: z.string().min(3),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  nickName: z.string().optional(),
  gender: z.string(),
  birthday: z.coerce.date(),
  nationalId: z.string().min(5),
  email: z.string().email(),
  phone: z.string().min(8),
  address: z.string().min(5),
  departmentId: z.string().uuid(),
  positionId: z.string().uuid(),
  managerId: z.string().uuid().nullable().optional(),
  hireDate: z.coerce.date(),
  probationDate: z.coerce.date().nullable().optional(),
  baseSalary: z.coerce.number().positive(),
  status: z.nativeEnum(EmployeeStatus).default(EmployeeStatus.PROBATION),
  role: z.nativeEnum(Role).default(Role.EMPLOYEE),
  companyId: z.string().uuid().optional(),
  branchId: z.string().uuid().optional(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

// Attendance Validation
export const checkInSchema = z.object({
  workMode: z.nativeEnum(WorkMode),
  gpsCoordinates: z.object({
    latitude: z.number(),
    longitude: z.number(),
  }).optional(),
});

// Leave Validation
export const createLeaveRequestSchema = z.object({
  leaveTypeId: z.string().uuid(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  halfDay: z.boolean().default(false),
  reason: z.string().min(5, 'Reason must be at least 5 characters'),
  attachmentUrl: z.string().url().optional().nullable(),
});

export const approveLeaveRequestSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  notes: z.string().optional(),
});

// Payroll Validation
export const generatePayrollSchema = z.object({
  payPeriodStart: z.coerce.date(),
  payPeriodEnd: z.coerce.date(),
});

// Recruitment Validation
export const createJobSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  departmentId: z.string().uuid(),
  requirements: z.string().min(10),
});

export const applyJobSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  resumeUrl: z.string().url(),
});

export const scheduleInterviewSchema = z.object({
  candidateId: z.string().uuid(),
  interviewerId: z.string().uuid(),
  scheduledAt: z.coerce.date(),
  location: z.string().optional(),
  type: z.string().default('ONLINE'),
});
