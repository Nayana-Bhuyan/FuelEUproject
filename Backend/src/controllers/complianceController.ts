import { Request, Response } from 'express';
import { ComplianceService } from '../services/ComplianceService';
import { ComplianceResponse } from '../types/compliance';

export class ComplianceController {
  static async getCompliance(req: Request, res: Response): Promise<void> {
    try {
      const year = parseInt(req.query.year as string, 10);

      if (isNaN(year)) {
        const response: ComplianceResponse = {
          success: false,
          data: null,
          error: 'Year parameter is required and must be a valid number',
        };
        res.status(400).json(response);
        return;
      }

      const data = ComplianceService.getComplianceByYear(year);
      const response: ComplianceResponse = {
        success: true,
        data,
        error: null,
      };
      res.json(response);
    } catch (error) {
      const response: ComplianceResponse = {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
      res.status(500).json(response);
    }
  }
}
