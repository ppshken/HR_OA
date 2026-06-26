import prisma from '../config/db';

export class AnnouncementService {
  static async listAnnouncements(companyId?: string) {
    return await prisma.announcement.findMany({
      where: companyId ? { companyId } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createAnnouncement(companyId: string, data: { title: string; content: string; targetAudience?: string; targetId?: string; status?: string }) {
    return await prisma.announcement.create({
      data: {
        companyId,
        title: data.title,
        content: data.content,
        targetAudience: data.targetAudience || 'ALL',
        targetId: data.targetId || null,
        status: data.status || 'PUBLISHED',
      },
    });
  }

  static async deleteAnnouncement(announcementId: string) {
    return await prisma.announcement.delete({
      where: { id: announcementId },
    });
  }
}
export default AnnouncementService;
