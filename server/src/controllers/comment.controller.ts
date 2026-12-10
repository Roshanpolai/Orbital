import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError';
import * as activityService from '../services/activity.service';
import * as commentService from '../services/comment.service';

export async function listComments(req: Request, res: Response, next: NextFunction) {
  try {
    const taskId = req.params.id as string;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 50);
    const data = await commentService.listTaskComments(taskId, page, limit);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function createComment(req: Request, res: Response, next: NextFunction) {
  try {
    const taskId = req.params.id as string;
    const comment = await commentService.addTaskComment(
      taskId,
      req.user!.id,
      req.user!.name,
      req.body.body
    );
    res.status(201).json({ comment });
  } catch (error) {
    next(error);
  }
}

export async function uploadAttachment(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError(400, 'FILE_REQUIRED', 'Please upload a file under field name "file"');
    }

    const taskId = req.params.id as string;
    const result = await commentService.addTaskAttachment(
      taskId,
      req.user!.id,
      req.user!.name,
      req.file
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function downloadAttachment(req: Request, res: Response, next: NextFunction) {
  try {
    const taskId = req.params.id as string;
    const filename = req.params.filename as string;
    const file = await commentService.getTaskAttachmentFile(taskId, filename);

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${file.originalName.replace(/"/g, '')}"`
    );
    res.sendFile(file.filePath);
  } catch (error) {
    next(error);
  }
}

export async function getTaskActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const taskId = req.params.id as string;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const data = await activityService.listTaskActivity(taskId, page, limit);
    res.json(data);
  } catch (error) {
    next(error);
  }
}
