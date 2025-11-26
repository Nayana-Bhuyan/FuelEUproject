import { Request, Response } from 'express';
import { ComplianceResponse } from '../types/compliance';

export const notFoundHandler = (req: Request, res: Response): void => {
  const response: ComplianceResponse = {
    success: false,
    data: null,
    error: `Route ${req.method} ${req.path} not found`,
  };
  res.status(404).json(response);
};

