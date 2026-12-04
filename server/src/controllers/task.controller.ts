import { NextFunction, Request, Response } from 'express';
import { TaskPriority, TaskStatus } from '@prisma/client';
import * as taskService from '../services/task.service';

export async function listProjectTasks(req: Request, res: Response, next: NextFunction) {
  try {
    const projectId = req.params.projectId as string;
    const data = await taskService.listTasksByProject(projectId, {
      search: req.query.search as string | undefined,
      priority: req.query.priority as TaskPriority | undefined,
      assigneeId: req.query.assigneeId as string | undefined,
      status: req.query.status as TaskStatus | undefined,
      overdue: req.query.overdue as 'true' | 'false' | undefined,
      page: Number(req.query.page || 1),
      limit: Number(req.query.limit || 100),
    });
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function createTask(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await taskService.createTask(
      req.user!.id,
      req.user!.name,
      req.workspaceMembership!.workspaceId,
      req.body
    );
    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
}

export async function updateTask(req: Request, res: Response, next: NextFunction) {
  try {
    const taskId = req.params.id as string;
    const task = await taskService.updateTask(
      taskId,
      req.user!.id,
      req.user!.name,
      req.workspaceMembership!.role,
      req.body
    );
    res.json({ task });
  } catch (error) {
    next(error);
  }
}

export async function deleteTask(req: Request, res: Response, next: NextFunction) {
  try {
    const taskId = req.params.id as string;
    const result = await taskService.deleteTask(taskId, req.user!.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
