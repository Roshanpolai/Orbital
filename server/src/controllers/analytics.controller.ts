import { NextFunction, Request, Response } from 'express';
import * as analyticsService from '../services/analytics.service';

export async function getProjectAnalytics(req: Request, res: Response, next: NextFunction) {
  try {
    const projectId = req.params.projectId as string;
    const data = await analyticsService.getProjectAnalytics(projectId);
    res.json(data);
  } catch (error) {
    next(error);
  }
}
