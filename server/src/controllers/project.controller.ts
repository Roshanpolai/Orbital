import { NextFunction, Request, Response } from 'express';
import * as projectService from '../services/project.service';
import * as activityService from '../services/activity.service';

export async function listWorkspaceProjects(req: Request, res: Response, next: NextFunction) {
  try {
    const workspaceId = req.params.workspaceId as string;
    const projects = await projectService.listProjectsByWorkspace(workspaceId);
    res.json({ projects });
  } catch (error) {
    next(error);
  }
}

export async function createProject(req: Request, res: Response, next: NextFunction) {
  try {
    const project = await projectService.createProject(req.user!.id, req.body);
    res.status(201).json({ project });
  } catch (error) {
    next(error);
  }
}

export async function getProject(req: Request, res: Response, next: NextFunction) {
  try {
    const projectId = req.params.id as string;
    const project = await projectService.getProjectById(
      projectId,
      req.workspaceMembership!.role
    );
    res.json({ project });
  } catch (error) {
    next(error);
  }
}

export async function updateProject(req: Request, res: Response, next: NextFunction) {
  try {
    const projectId = req.params.id as string;
    const project = await projectService.updateProject(projectId, req.body);
    res.json({ project });
  } catch (error) {
    next(error);
  }
}

export async function deleteProject(req: Request, res: Response, next: NextFunction) {
  try {
    const projectId = req.params.id as string;
    const result = await projectService.deleteProject(projectId);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getProjectActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const projectId = req.params.projectId as string;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const data = await activityService.listProjectActivity(projectId, page, limit);
    res.json(data);
  } catch (error) {
    next(error);
  }
}
