import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AnnouncementService } from '../services/announcement.service';

export class AnnouncementController {
  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') return res.status(400).json({ message: 'Company context required' });

      const announcements = await AnnouncementService.listAnnouncements(companyId);
      return res.status(200).json({ data: announcements });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') return res.status(400).json({ message: 'Company context required' });

      const { title, content, targetAudience, targetId, status } = req.body;
      if (!title || !content) {
        return res.status(400).json({ message: 'title and content are required' });
      }

      const announcement = await AnnouncementService.createAnnouncement(companyId, {
        title,
        content,
        targetAudience,
        targetId,
        status,
      });

      return res.status(201).json({ message: 'Announcement created successfully', data: announcement });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await AnnouncementService.deleteAnnouncement(id);
      return res.status(200).json({ message: 'Announcement deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
export default AnnouncementController;
