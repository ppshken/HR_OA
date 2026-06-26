import prisma from '../config/db';
import env from '../config/env';

export class NotificationService {
  static async sendNotification(userId: string, title: string, message: string, type: string, link?: string) {
    // 1. Save alert details in MySQL database
    const notification = await prisma.notification.create({
      data: {
        userId,
        title,
        message,
        type,
        link,
      },
    });

    // 2. Dispatch simulated or SMTP email
    await this.sendMail(userId, title, message);

    return notification;
  }

  private static async sendMail(userId: string, subject: string, body: string) {
    try {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) return;

      console.log(`[EMAIL DISPATCH] To: ${user.email} | Subject: ${subject} | Body: ${body}`);

      // If SMTP configurations are active, we can integrate nodemailer here
      if (env.SMTP_HOST && env.SMTP_USER) {
        // Dynamic import to prevent startup crashing if library issues arise
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_PORT === 465,
          auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          },
        });

        await transporter.sendMail({
          from: env.SMTP_FROM || 'no-reply@hrportal.com',
          to: user.email,
          subject,
          text: body,
        });
      }
    } catch (err) {
      console.error('Failed to dispatch notification email:', err);
    }
  }

  static async notifyApprover(leaveRequestId: string) {
    const leave = await prisma.leaveRequest.findUnique({
      where: { id: leaveRequestId },
      include: {
        employee: true,
        leaveType: true,
      },
    });

    if (!leave) return;

    // Locate department managers or HR admins to review the pending request
    const department = await prisma.department.findUnique({
      where: { id: leave.employee.departmentId },
    });

    if (department && department.managerId) {
      const manager = await prisma.employee.findUnique({
        where: { id: department.managerId },
      });

      if (manager && manager.userId) {
        await this.sendNotification(
          manager.userId,
          'Pending Leave Request',
          `${leave.employee.firstName} ${leave.employee.lastName} requested ${leave.leaveType.name} starting ${leave.startDate.toLocaleDateString()}`,
          'LEAVE',
          `/leaves/approval`
        );
      }
    }
  }
}
export default NotificationService;
