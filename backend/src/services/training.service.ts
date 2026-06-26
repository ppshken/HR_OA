import prisma from '../config/db';
import { EnrollmentStatus } from '@prisma/client';

export class TrainingService {
  static async listCourses(companyId?: string) {
    return await prisma.course.findMany({
      where: companyId ? { companyId } : undefined,
      include: {
        enrollments: {
          include: {
            employee: {
              select: { id: true, firstName: true, lastName: true, employeeCode: true },
            },
          },
        },
      },
      orderBy: { startDate: 'asc' },
    });
  }

  static async createCourse(companyId: string, data: { title: string; description: string; trainer: string; startDate: Date; endDate: Date }) {
    return await prisma.course.create({
      data: {
        companyId,
        title: data.title,
        description: data.description,
        trainer: data.trainer,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
      },
    });
  }

  static async enrollEmployee(courseId: string, employeeId: string) {
    const existing = await prisma.enrollment.findFirst({
      where: { courseId, employeeId },
    });
    if (existing) throw new Error('Employee is already enrolled in this course');

    return await prisma.enrollment.create({
      data: {
        courseId,
        employeeId,
        status: EnrollmentStatus.ENROLLED,
        progressPercentage: 0,
      },
    });
  }

  static async updateProgress(enrollmentId: string, data: { progressPercentage: number; status?: EnrollmentStatus; certificateUrl?: string }) {
    return await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        progressPercentage: data.progressPercentage,
        status: data.status,
        certificateUrl: data.certificateUrl,
      },
    });
  }

  static async deleteCourse(courseId: string) {
    return await prisma.course.delete({
      where: { id: courseId },
    });
  }
}
export default TrainingService;
