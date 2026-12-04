import { NextFunction, Request, Response } from 'express';
import * as workspaceService from '../services/workspace.service';

export async function listWorkspaces(req: Request, res: Response, next: NextFunction) {
  try {
    const workspaces = await workspaceService.listUserWorkspaces(req.user!.id);
    res.json({ workspaces });
  } catch (error) {
    next(error);
  }
}

export async function createWorkspace(req: Request, res: Response, next: NextFunction) {
  try {
    const workspace = await workspaceService.createWorkspace(req.user!.id, req.body);
    res.status(201).json({ workspace });
  } catch (error) {
    next(error);
  }
}

export async function getWorkspace(req: Request, res: Response, next: NextFunction) {
  try {
    const workspaceId = req.params.id as string;
    const workspace = await workspaceService.getWorkspaceById(
      workspaceId,
      req.workspaceMembership!.role
    );
    res.json({ workspace });
  } catch (error) {
    next(error);
  }
}

export async function updateWorkspace(req: Request, res: Response, next: NextFunction) {
  try {
    const workspaceId = req.params.id as string;
    const workspace = await workspaceService.updateWorkspace(workspaceId, req.body);
    res.json({ workspace });
  } catch (error) {
    next(error);
  }
}

export async function deleteWorkspace(req: Request, res: Response, next: NextFunction) {
  try {
    const workspaceId = req.params.id as string;
    const result = await workspaceService.deleteWorkspace(workspaceId);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function listMembers(req: Request, res: Response, next: NextFunction) {
  try {
    const workspaceId = req.params.id as string;
    const members = await workspaceService.listWorkspaceMembers(workspaceId);
    res.json({ members });
  } catch (error) {
    next(error);
  }
}

export async function inviteMember(req: Request, res: Response, next: NextFunction) {
  try {
    const workspaceId = req.params.id as string;
    const member = await workspaceService.inviteMember(workspaceId, req.user!.name, req.body);
    res.status(201).json({ member });
  } catch (error) {
    next(error);
  }
}

export async function updateMemberRole(req: Request, res: Response, next: NextFunction) {
  try {
    const workspaceId = req.params.id as string;
    const userId = req.params.userId as string;
    const member = await workspaceService.updateMemberRole(workspaceId, userId, req.body.role);
    res.json({ member });
  } catch (error) {
    next(error);
  }
}

export async function removeMember(req: Request, res: Response, next: NextFunction) {
  try {
    const workspaceId = req.params.id as string;
    const userId = req.params.userId as string;
    const result = await workspaceService.removeMember(workspaceId, userId);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
