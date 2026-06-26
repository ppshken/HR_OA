import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class CompanyService {
  static async listCompanies() {
    return prisma.company.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getCompany(id: string) {
    return prisma.company.findUnique({
      where: { id },
    });
  }

  static async createCompany(data: {
    name: string;
    code: string;
    domain?: string | null;
    status?: string;
    subscriptionType?: string;
  }) {
    return prisma.company.create({
      data: {
        name: data.name,
        code: data.code,
        domain: data.domain,
        status: data.status || 'ACTIVE',
        subscriptionType: data.subscriptionType || 'FREE',
      },
    });
  }

  static async updateCompany(
    id: string,
    data: {
      name?: string;
      code?: string;
      domain?: string | null;
      status?: string;
      subscriptionType?: string;
    }
  ) {
    return prisma.company.update({
      where: { id },
      data,
    });
  }

  static async deleteCompany(id: string) {
    return prisma.company.delete({
      where: { id },
    });
  }
}
