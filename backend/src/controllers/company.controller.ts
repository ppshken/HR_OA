import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { CompanyService } from '../services/company.service';

export class CompanyController {
  static async list(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const companies = await CompanyService.listCompanies();
      return res.status(200).json({ data: companies });
    } catch (error) {
      next(error);
    }
  }

  static async get(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const company = await CompanyService.getCompany(id);
      if (!company) return res.status(404).json({ message: 'Company not found' });
      return res.status(200).json({ data: company });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { name, code, domain, status, subscriptionType } = req.body;
      if (!name || !code) {
        return res.status(400).json({ message: 'Name and code are required' });
      }

      const company = await CompanyService.createCompany({
        name,
        code,
        domain: domain !== undefined && domain !== '' ? domain : null,
        status: status || undefined,
        subscriptionType: subscriptionType || undefined,
      });
      return res.status(201).json({ message: 'Company created successfully', data: company });
    } catch (error) {
      next(error);
    }
  }

  static async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { name, code, domain, status, subscriptionType } = req.body;

      const company = await CompanyService.updateCompany(id, {
        name,
        code,
        domain: domain !== undefined ? (domain !== '' ? domain : null) : undefined,
        status,
        subscriptionType,
      });
      return res.status(200).json({ message: 'Company updated successfully', data: company });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await CompanyService.deleteCompany(id);
      return res.status(200).json({ message: 'Company deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
export default CompanyController;
