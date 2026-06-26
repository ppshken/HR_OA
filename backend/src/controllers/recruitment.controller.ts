import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import prisma from '../config/db';
import { createJobSchema, applyJobSchema, scheduleInterviewSchema } from '../validation/schemas';
import { RecruitmentStatus } from '@prisma/client';

export class RecruitmentController {
  static async createJob(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required' }); }

      const input = createJobSchema.parse(req.body);

      const job = await prisma.job.create({
        data: {
          companyId,
          ...input,
          status: 'OPEN',
        },
      });

      return res.status(201).json({
        message: 'Job posting published successfully',
        data: job,
      });
    } catch (error) {
      next(error);
    }
  }

  static async applyJob(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobId } = req.params;
      const input = applyJobSchema.parse(req.body);

      const candidate = await prisma.candidate.create({
        data: {
          jobId,
          ...input,
          status: RecruitmentStatus.APPLIED,
        },
      });

      return res.status(201).json({
        message: 'Application submitted successfully',
        data: candidate,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getJobs(req: Request, res: Response, next: NextFunction) {
    try {
      const { companyId } = req.query;

      const jobs = await prisma.job.findMany({
        where: {
          ...(companyId && { companyId: companyId as string }),
          status: 'OPEN',
        },
        orderBy: { createdAt: 'desc' },
      });

      return res.status(200).json({ data: jobs });
    } catch (error) {
      next(error);
    }
  }

  static async getCandidates(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== 'SUPER_ADMIN') { return res.status(400).json({ message: 'Company context required' }); }

      const candidates = await prisma.candidate.findMany({
        where: {
          job: { companyId },
        },
        include: {
          job: { select: { title: true } },
          interviews: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      return res.status(200).json({ data: candidates });
    } catch (error) {
      next(error);
    }
  }

  static async scheduleInterview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = scheduleInterviewSchema.parse(req.body);

      const interview = await prisma.$transaction(async (tx) => {
        const item = await tx.interview.create({
          data: {
            candidateId: input.candidateId,
            interviewerId: input.interviewerId,
            scheduledAt: input.scheduledAt,
            location: input.location || null,
            type: input.type,
            status: 'SCHEDULED',
          },
        });

        await tx.candidate.update({
          where: { id: input.candidateId },
          data: { status: RecruitmentStatus.INTERVIEWING },
        });

        return item;
      });

      return res.status(201).json({
        message: 'Interview scheduled successfully',
        data: interview,
      });
    } catch (error) {
      next(error);
    }
  }
}
export default RecruitmentController;
