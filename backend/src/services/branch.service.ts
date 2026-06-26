import prisma from '../config/db';

export class BranchService {
  static async listBranches(companyId?: string | null) {
    return await prisma.branch.findMany({
      where: companyId ? { companyId } : undefined,
      orderBy: { name: 'asc' },
    });
  }

  static async createBranch(companyId: string, data: { name: string; address: string; phone?: string; latitude?: number; longitude?: number; radius?: number }) {
    return await prisma.branch.create({
      data: {
        companyId,
        name: data.name,
        address: data.address,
        phone: data.phone,
        latitude: data.latitude !== undefined && data.latitude !== null ? Number(data.latitude) : null,
        longitude: data.longitude !== undefined && data.longitude !== null ? Number(data.longitude) : null,
        radius: data.radius !== undefined && data.radius !== null ? Number(data.radius) : undefined,
      },
    });
  }

  static async updateBranch(id: string, data: { name?: string; address?: string; phone?: string; latitude?: number | null; longitude?: number | null; radius?: number }) {
    return await prisma.branch.update({
      where: { id },
      data: {
        name: data.name,
        address: data.address,
        phone: data.phone,
        latitude: data.latitude !== undefined ? (data.latitude !== null ? Number(data.latitude) : null) : undefined,
        longitude: data.longitude !== undefined ? (data.longitude !== null ? Number(data.longitude) : null) : undefined,
        radius: data.radius !== undefined && data.radius !== null ? Number(data.radius) : undefined,
      },
    });
  }

  static async deleteBranch(id: string) {
    return await prisma.branch.delete({
      where: { id },
    });
  }
}
export default BranchService;
