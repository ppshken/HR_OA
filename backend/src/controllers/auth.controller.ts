import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { loginSchema, verify2faSchema } from '../validation/schemas';
import prisma from '../config/db';

export class AuthController {
  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const ipAddress = req.ip;
      const userAgent = req.headers['user-agent'];

      const result = await AuthService.login(email, password, ipAddress, userAgent);

      if (result.mfaRequired) {
        return res.status(200).json({
          message: 'Two-factor authentication required',
          mfaRequired: true,
          tempToken: result.tempToken,
        });
      }

      // Set HttpOnly refresh token cookie
      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      return res.status(200).json({
        message: 'Login successful',
        mfaRequired: false,
        accessToken: result.accessToken,
        user: result.user,
      });
    } catch (error) {
      next(error);
    }
  }

  static async verify2FA(req: Request, res: Response, next: NextFunction) {
    try {
      const { code, tempToken } = verify2faSchema.parse(req.body);
      const ipAddress = req.ip;
      const userAgent = req.headers['user-agent'];

      const result = await AuthService.verify2FA(code, tempToken, ipAddress, userAgent);

      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return res.status(200).json({
        message: 'MFA verified successfully',
        accessToken: result.accessToken,
        user: result.user,
      });
    } catch (error) {
      next(error);
    }
  }

  static async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

      if (!refreshToken) {
        return res.status(401).json({ message: 'Refresh token not found' });
      }

      const ipAddress = req.ip;
      const userAgent = req.headers['user-agent'];

      const result = await AuthService.refreshSession(refreshToken, ipAddress, userAgent);

      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return res.status(200).json({
        accessToken: result.accessToken,
        user: (result as any).user,
      });
    } catch (error) {
      next(error);
    }
  }

  static async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
      if (refreshToken) {
        await AuthService.logout(refreshToken);
      }
      res.clearCookie('refreshToken');
      return res.status(200).json({ message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async setupAdmin(_req: Request, res: Response, next: NextFunction) {
    try {
      // Small API to conjure a Super Admin if requested
      const { PrismaClient, Role, UserStatus } = require('@prisma/client');
      const prisma = new PrismaClient();
      const bcrypt = require('bcryptjs');

      const existingSuperAdmin = await prisma.user.findFirst({ where: { role: Role.SUPER_ADMIN } });
      if (existingSuperAdmin) {
        return res.status(400).json({ message: 'Super admin already exists', email: existingSuperAdmin.email });
      }

      const passwordHash = await bcrypt.hash('Welcome@SUPERADMIN', 10);
      const superAdmin = await prisma.user.create({
        data: {
          email: 'superadmin@company.com',
          passwordHash,
          role: Role.SUPER_ADMIN,
          status: UserStatus.ACTIVE,
          isEmailVerified: true,
        }
      });

      return res.status(201).json({ 
        message: 'Super admin created successfully', 
        email: superAdmin.email,
        password: 'Welcome@SUPERADMIN'
      });
    } catch (error) {
      next(error);
    }
  }

  static async enable2FA(req: any, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ message: 'Unauthorized' });

      const mockSecret = 'MOCK' + Math.random().toString(36).substring(2, 10).toUpperCase();

      await prisma.user.update({
        where: { id: userId },
        data: {
          twoFactorSecret: mockSecret,
          isTwoFactorEnabled: true,
        },
      });

      return res.status(200).json({
        message: '2FA enabled successfully',
        secret: mockSecret,
        qrCodeUrl: `otpauth://totp/HREnterprise:${req.user.email}?secret=${mockSecret}&issuer=HREnterprise`,
      });
    } catch (error) {
      next(error);
    }
  }

  static async disable2FA(req: any, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ message: 'Unauthorized' });

      await prisma.user.update({
        where: { id: userId },
        data: {
          twoFactorSecret: null,
          isTwoFactorEnabled: false,
        },
      });

      return res.status(200).json({ message: '2FA disabled successfully' });
    } catch (error) {
      next(error);
    }
  }
}
export default AuthController;
