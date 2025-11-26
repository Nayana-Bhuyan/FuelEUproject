import { Request, Response } from 'express';
import { BankingService } from '../services/BankingService';
import { ComplianceResponse } from '../types/compliance';

export class BankingController {
  static async bank(req: Request, res: Response): Promise<void> {
    try {
      const year = parseInt(req.body.year as string, 10);

      if (isNaN(year)) {
        const response: ComplianceResponse = {
          success: false,
          data: null,
          error: 'Year is required and must be a valid number',
        };
        res.status(400).json(response);
        return;
      }

      const data = BankingService.bank(year);
      const response: ComplianceResponse = {
        success: true,
        data,
        error: null,
      };
      res.json(response);
    } catch (error) {
      const statusCode = error instanceof Error && error.message.includes('Cannot bank') ? 400 : 500;
      const response: ComplianceResponse = {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
      res.status(statusCode).json(response);
    }
  }

  static async apply(req: Request, res: Response): Promise<void> {
    try {
      const year = parseInt(req.body.year as string, 10);

      if (isNaN(year)) {
        const response: ComplianceResponse = {
          success: false,
          data: null,
          error: 'Year is required and must be a valid number',
        };
        res.status(400).json(response);
        return;
      }

      const data = BankingService.apply(year);
      const response: ComplianceResponse = {
        success: true,
        data,
        error: null,
      };
      res.json(response);
    } catch (error) {
      const statusCode = error instanceof Error && 
        (error.message.includes('Cannot apply') || error.message.includes('must be')) ? 400 : 500;
      const response: ComplianceResponse = {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
      res.status(statusCode).json(response);
    }
  }
}

