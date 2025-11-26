import { Request, Response } from 'express';
import { PoolingService } from '../services/poolingService';
import { Pool } from '../models/Pool';

export class PoolController {
  /**
   * POST /pools
   * Create a new pool with redistribution logic
   */
  static async createPool(req: Request, res: Response): Promise<void> {
    try {
      const { year, members } = req.body;

      // Validate request body
      if (!year || !members) {
        res.status(400).json({
          success: false,
          error: 'Missing required fields: year and members'
        });
        return;
      }

      if (!Array.isArray(members) || members.length === 0) {
        res.status(400).json({
          success: false,
          error: 'Members must be a non-empty array'
        });
        return;
      }

      if (typeof year !== 'number') {
        res.status(400).json({
          success: false,
          error: 'Year must be a number'
        });
        return;
      }

      // Create pool using service
      const poolResult = PoolingService.createPool({ year, members });

      // Save pool to database
      const pool = new Pool(poolResult);
      pool.save();

      res.status(201).json({
        success: true,
        data: pool.toJSON()
      });
    } catch (error: any) {
      // Handle specific error types
      if (error.message.includes('Missing ships')) {
        res.status(404).json({
          success: false,
          error: error.message
        });
        return;
      }

      if (error.message.includes('Invalid poolSum') || error.message.includes('Rule violation')) {
        res.status(400).json({
          success: false,
          error: error.message
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error'
      });
    }
  }
}

