import prisma from '../config/db';

export class PositionService {
  static async listPositions(companyId?: string | null) {
    return await prisma.position.findMany({
      where: companyId ? { companyId } : undefined,
      include: {
        department: { select: { id: true, name: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  static async createPosition(companyId: string, data: { name: string; departmentId: string; grade?: string; salaryRangeMin?: number; salaryRangeMax?: number }) {
    return await prisma.position.create({
      data: {
        companyId,
        name: data.name,
        departmentId: data.departmentId,
        grade: data.grade || null,
        salaryRangeMin: data.salaryRangeMin || null,
        salaryRangeMax: data.salaryRangeMax || null,
      },
    });
  }

  static async updatePosition(id: string, data: { name?: string; departmentId?: string; grade?: string; salaryRangeMin?: number; salaryRangeMax?: number }) {
    return await prisma.position.update({
      where: { id },
      data: {
        name: data.name,
        departmentId: data.departmentId,
        grade: data.grade !== undefined ? (data.grade || null) : undefined,
        salaryRangeMin: data.salaryRangeMin !== undefined ? (data.salaryRangeMin || null) : undefined,
        salaryRangeMax: data.salaryRangeMax !== undefined ? (data.salaryRangeMax || null) : undefined,
      },
    });
  }

  static async deletePosition(id: string) {
    return await prisma.position.delete({
      where: { id },
    });
  }
}
export default PositionService;
