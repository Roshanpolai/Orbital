import { WorkspaceRole } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email: string;
        avatarUrl: string | null;
      };
      workspaceMembership?: {
        workspaceId: string;
        userId: string;
        role: WorkspaceRole;
      };
    }
  }
}

export {};
