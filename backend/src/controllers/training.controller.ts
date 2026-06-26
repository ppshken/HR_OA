import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { TrainingService } from '../services/training.service';
import { EnrollmentStatus } from '@prisma/client';

export class TrainingController {
  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') return res.status(400).json({ message: 'Company context required' });

      const courses = await TrainingService.listCourses(companyId);
      return res.status(200).json({ data: courses });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') return res.status(400).json({ message: 'Company context required' });

      const { title, description, trainer, startDate, endDate } = req.body;
      if (!title || !description || !trainer || !startDate || !endDate) {
        return res.status(400).json({ message: 'Missing course specifications' });
      }

      const course = await TrainingService.createCourse(companyId, {
        title,
        description,
        trainer,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      });

      return res.status(201).json({ message: 'Course created successfully', data: course });
    } catch (error) {
      next(error);
    }
  }

  static async enroll(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params; // courseId
      const { employeeId } = req.body;
      if (!employeeId) return res.status(400).json({ message: 'employeeId is required' });

      const enrollment = await TrainingService.enrollEmployee(id, employeeId);
      return res.status(201).json({ message: 'Employee enrolled successfully', data: enrollment });
    } catch (error) {
      next(error);
    }
  }

  static async updateProgress(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { enrollmentId } = req.params;
      const { progressPercentage, status, certificateUrl } = req.body;

      if (progressPercentage === undefined) {
        return res.status(400).json({ message: 'progressPercentage is required' });
      }

      const enrollment = await TrainingService.updateProgress(enrollmentId, {
        progressPercentage: Number(progressPercentage),
        status: status as EnrollmentStatus,
        certificateUrl,
      });

      return res.status(200).json({ message: 'Enrollment progress updated successfully', data: enrollment });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await TrainingService.deleteCourse(id);
      return res.status(200).json({ message: 'Course deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
export default TrainingController;
