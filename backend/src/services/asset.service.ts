import prisma from '../config/db';
import { AssetType, AssetStatus } from '@prisma/client';

export class AssetService {
  static async listAssets(companyId?: string) {
    return await prisma.asset.findMany({
      where: companyId ? { companyId } : undefined,
      include: {
        assignments: {
          where: { returnedAt: null },
          include: {
            employee: {
              select: { id: true, firstName: true, lastName: true, employeeCode: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createAsset(companyId: string, data: { name: string; type: AssetType; serialNumber: string }) {
    return await prisma.asset.create({
      data: {
        companyId,
        name: data.name,
        type: data.type,
        serialNumber: data.serialNumber,
        status: AssetStatus.AVAILABLE,
      },
    });
  }

  static async assignAsset(assetId: string, employeeId: string, notes?: string) {
    return await prisma.$transaction(async (tx) => {
      const asset = await tx.asset.findUnique({ where: { id: assetId } });
      if (!asset) throw new Error('Asset not found');
      if (asset.status !== AssetStatus.AVAILABLE) {
        throw new Error('Asset is not available for assignment');
      }

      const employee = await tx.employee.findUnique({ where: { id: employeeId } });
      if (!employee) throw new Error('Employee not found');

      // Update asset status
      await tx.asset.update({
        where: { id: assetId },
        data: { status: AssetStatus.ASSIGNED },
      });

      // Create assignment log
      return await tx.assetAssignment.create({
        data: {
          assetId,
          employeeId,
          notes,
        },
      });
    });
  }

  static async returnAsset(assignmentId: string, notes?: string) {
    return await prisma.$transaction(async (tx) => {
      const assignment = await tx.assetAssignment.findUnique({ where: { id: assignmentId } });
      if (!assignment) throw new Error('Asset assignment not found');
      if (assignment.returnedAt) throw new Error('Asset already returned');

      // Update assignment
      const updatedAssignment = await tx.assetAssignment.update({
        where: { id: assignmentId },
        data: {
          returnedAt: new Date(),
          notes: notes || assignment.notes,
        },
      });

      // Update asset status back to AVAILABLE
      await tx.asset.update({
        where: { id: assignment.assetId },
        data: { status: AssetStatus.AVAILABLE },
      });

      return updatedAssignment;
    });
  }

  static async deleteAsset(assetId: string) {
    return await prisma.asset.delete({
      where: { id: assetId },
    });
  }
}
export default AssetService;
