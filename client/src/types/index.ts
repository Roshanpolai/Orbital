export type WorkspaceRole = 'ADMIN' | 'PROJECT_MANAGER' | 'DEVELOPER' | 'VIEWER';
export type ProjectStatus = 'ACTIVE' | 'ARCHIVED' | 'COMPLETED';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  role: WorkspaceRole;
  memberCount: number;
  projectCount: number;
  createdAt: string;
}

export interface WorkspaceMember {
  id: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  taskCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDetail extends Project {
  workspaceName: string;
  role: WorkspaceRole;
}

export interface TaskAttachment {
  id: string;
  originalName: string;
  filename: string;
  mimeType: string;
  size: number;
  url: string;
  uploadedById: string;
  uploadedByName: string;
  createdAt: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
}

export interface ActivityLogItem {
  id: string;
  workspaceId: string;
  projectId: string | null;
  taskId: string | null;
  actorId: string;
  action: string;
  summary: string;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
  task?: {
    id: string;
    title: string;
  } | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  assigneeId: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  position: number;
  startDate: string | null;
  dueDate: string | null;
  blockedByTaskId: string | null;
  attachments?: TaskAttachment[];
  createdById: string;
  createdAt: string;
  updatedAt: string;
  assignee: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  } | null;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  blockedByTask: {
    id: string;
    title: string;
    status: TaskStatus;
  } | null;
  _count: {
    comments: number;
  };
}

export interface RecentTaskSummary {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assignee: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
}

export interface ProjectAnalytics {
  project: {
    id: string;
    name: string;
    description: string | null;
    status: ProjectStatus;
  };
  summary: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    todoTasks: number;
    pendingTasks: number;
    overdueTasks: number;
    completionPercentage: number;
  };
  memberStats: Array<{
    userId: string;
    name: string;
    completed: number;
    pending: number;
    total: number;
  }>;
  weeklyTrends: Array<{
    week: string;
    created: number;
    completed: number;
  }>;
  priorityBreakdown: Array<{
    priority: TaskPriority;
    count: number;
  }>;
  recentTasks: RecentTaskSummary[];
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  entityId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}
