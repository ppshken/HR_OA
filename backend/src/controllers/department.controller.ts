import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import { DepartmentService } from "../services/department.service";

export class DepartmentController {
  static async list(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const companyId = req.user?.companyId || req.body?.companyId || (req.query?.companyId as string);
      if (!companyId && req.user?.role !== "SUPER_ADMIN") {
        return res.status(400).json({ message: "Company context required" });
      }

      const departments = await DepartmentService.listDepartments(companyId);
      return res.status(200).json({ data: departments });
    } catch (error) {
      next(error);
    }
  }

  static async create(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const companyId = req.user?.companyId || req.body.companyId;
      if (!companyId) {
        return res
          .status(400)
          .json({
            message: "Company context required. Please select a company.",
          });
      }

      const { name, branchId, parentId, managerId } = req.body;
      if (!name || !branchId) {
        return res
          .status(400)
          .json({ message: "Name and branchId are required" });
      }

      const department = await DepartmentService.createDepartment(companyId, {
        name,
        branchId,
        parentId,
        managerId,
      });
      return res
        .status(201)
        .json({ message: "Department created successfully", data: department });
    } catch (error) {
      next(error);
    }
  }

  static async update(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { id } = req.params;
      const { name, branchId, parentId, managerId } = req.body;

      const department = await DepartmentService.updateDepartment(id, {
        name,
        branchId,
        parentId,
        managerId,
      });
      return res
        .status(200)
        .json({ message: "Department updated successfully", data: department });
    } catch (error) {
      next(error);
    }
  }

  static async delete(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { id } = req.params;
      await DepartmentService.deleteDepartment(id);
      return res
        .status(200)
        .json({ message: "Department deleted successfully" });
    } catch (error) {
      next(error);
    }
  }
}
export default DepartmentController;
