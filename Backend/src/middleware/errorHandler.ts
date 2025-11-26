import { Request, Response, NextFunction } from 'express';
import { ComplianceResponse } from '../types/compliance';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const response: ComplianceResponse = {
    success: false,
    data: null,
    error: err.message || 'Internal server error',
  };

  const statusCode = err.message.includes('Cannot') || err.message.includes('must be') ? 400 : 500;
  res.status(statusCode).json(response);
};

