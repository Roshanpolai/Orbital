import { NextFunction, Request, Response } from 'express';
import * as aiService from '../services/ai.service';

export async function projectSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await aiService.generateProjectSummary(req.body.projectId);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function taskDescription(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await aiService.generateTaskDescription(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function prioritize(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await aiService.recommendPriorities(req.body.projectId);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function meetingSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await aiService.summarizeMeetingNotes(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
