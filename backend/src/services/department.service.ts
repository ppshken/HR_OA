import prisma from '../config/db';

export class DepartmentService {
  static async listDepartments(companyId?: string | null) {
    return await prisma.department.findMany({
      where: companyId ? { companyId } : undefined,
      include: {
        branch: { select: { id: true, name: true } },
        parent: { select: { id: true, name: true } },
        manager: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  static async createDepartment(companyId: string, data: { name: string; branchId: string; parentId?: string; managerId?: string }) {
    return await prisma.department.create({
      data: {
        companyId,
        name: data.name,
        branchId: data.branchId,
        parentId: data.parentId || null,
        managerId: data.managerId || null,
      },
    });
  }

  static async updateDepartment(id: string, data: { name?: string; branchId?: string; parentId?: string; managerId?: string }) {
    return await prisma.department.update({
      where: { id },
      data: {
        name: data.name,
        branchId: data.branchId,
        parentId: data.parentId !== undefined ? (data.parentId || null) : undefined,
        managerId: data.managerId !== undefined ? (data.managerId || null) : undefined,
      },
    });
  }

  static async deleteDepartment(id: string) {
    return await prisma.department.delete({
      where: { id },
    });
  }
}
export default DepartmentService;
