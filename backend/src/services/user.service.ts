import { PrismaClient, Role, UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export class UserService {
  static async listUsers(companyId?: string | null) {
    // If companyId is provided, filter by it. Super admins might pass null to see all.
    const whereClause: any = companyId ? { companyId } : {};
    whereClause.role = { not: Role.EMPLOYEE };
    return prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        companyId: true,
        isEmailVerified: true,
        createdAt: true,
        updatedAt: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getUser(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        companyId: true,
        createdAt: true,
      },
    });
  }

  static async createUser(data: {
    email: string;
    password?: string;
    role: Role;
    status?: UserStatus;
    companyId?: string | null;
  }) {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new Error('Email already in use');
    }

    const defaultPassword = data.password || 'Password@1234';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    return prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: data.role,
        status: data.status || UserStatus.ACTIVE,
        companyId: data.companyId || null,
        isEmailVerified: true,
      },
      select: { id: true, email: true, role: true, status: true, companyId: true },
    });
  }

  static async updateUser(
    id: string,
    data: {
      email?: string;
      password?: string;
      role?: Role;
      status?: UserStatus;
      companyId?: string | null;
    }
  ) {
    const updateData: any = { ...data };
    if (data.password) {
      updateData.passwordHash = await bcrypt.hash(data.password, 10);
      delete updateData.password;
    }

    // Convert empty companyId string to null if passed
    if (updateData.companyId === '') {
      updateData.companyId = null;
    }

    return prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, email: true, role: true, status: true, companyId: true },
    });
  }

  static async deleteUser(id: string) {
    return prisma.user.delete({
      where: { id },
    });
  }
}
