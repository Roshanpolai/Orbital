export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'TeamFlow AI API',
    version: '1.0.0',
    description:
      'AI-powered project management and team collaboration REST API with strict RBAC, Redis caching/rate-limiting, Socket.IO real-time collaboration, and provider-agnostic AI assistance.',
  },
  servers: [{ url: '/api', description: 'TeamFlow API Base' }],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ BearerAuth: [] }],
  tags: [
    { name: 'Health' },
    { name: 'Auth & Profile' },
    { name: 'Workspaces & RBAC' },
    { name: 'Projects' },
    { name: 'Tasks, Comments & Activity' },
    { name: 'AI Assistant' },
    { name: 'Notifications & Analytics' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'API health check',
        security: [],
        responses: { 200: { description: 'Service is healthy' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth & Profile'],
        summary: 'Register a new user account',
        security: [],
        responses: { 201: { description: 'User registered' }, 409: { description: 'Email exists' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth & Profile'],
        summary: 'Sign in with email & password',
        security: [],
        responses: { 200: { description: 'Signed in' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth & Profile'],
        summary: 'Clear refresh token cookie',
        security: [],
        responses: { 200: { description: 'Logged out' } },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth & Profile'],
        summary: 'Issue a fresh access token using refresh cookie',
        security: [],
        responses: { 200: { description: 'Token refreshed' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth & Profile'],
        summary: 'Request password reset token',
        security: [],
        responses: { 200: { description: 'Generic reset confirmation' } },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Auth & Profile'],
        summary: 'Reset password using token',
        security: [],
        responses: { 200: { description: 'Password updated' }, 400: { description: 'Invalid/expired token' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth & Profile'],
        summary: 'Get authenticated user profile',
        responses: { 200: { description: 'Current user' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/auth/providers': {
      get: {
        tags: ['Auth & Profile'],
        summary: 'Check enabled OAuth providers (e.g., Google)',
        security: [],
        responses: { 200: { description: 'Enabled providers' } },
      },
    },
    '/auth/google': {
      get: {
        tags: ['Auth & Profile'],
        summary: 'Redirect to Google OAuth 2.0 consent screen',
        security: [],
        responses: { 302: { description: 'Redirect to Google or login error' } },
      },
    },
    '/users/me': {
      patch: {
        tags: ['Auth & Profile'],
        summary: 'Update authenticated user profile',
        responses: { 200: { description: 'Updated profile' } },
      },
    },
    '/workspaces': {
      get: {
        tags: ['Workspaces & RBAC'],
        summary: 'List workspaces the user belongs to',
        responses: { 200: { description: 'Workspace list' } },
      },
      post: {
        tags: ['Workspaces & RBAC'],
        summary: 'Create a new workspace (creator becomes ADMIN)',
        responses: { 201: { description: 'Workspace created' } },
      },
    },
    '/workspaces/{id}': {
      get: {
        tags: ['Workspaces & RBAC'],
        summary: 'Get workspace details and members',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Workspace detail' }, 403: { description: 'Forbidden' } },
      },
      patch: {
        tags: ['Workspaces & RBAC'],
        summary: 'Update workspace (ADMIN only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Workspace updated' }, 403: { description: 'Forbidden' } },
      },
      delete: {
        tags: ['Workspaces & RBAC'],
        summary: 'Delete workspace (ADMIN only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Workspace deleted' }, 403: { description: 'Forbidden' } },
      },
    },
    '/workspaces/{id}/invite': {
      post: {
        tags: ['Workspaces & RBAC'],
        summary: 'Invite a registered user by email (ADMIN only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 201: { description: 'Member added' }, 403: { description: 'Forbidden' } },
      },
    },
    '/workspaces/{id}/members/{userId}': {
      patch: {
        tags: ['Workspaces & RBAC'],
        summary: 'Update member role (ADMIN only)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'userId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { 200: { description: 'Role updated' }, 403: { description: 'Forbidden' } },
      },
      delete: {
        tags: ['Workspaces & RBAC'],
        summary: 'Remove member from workspace (ADMIN only)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'userId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { 200: { description: 'Member removed' }, 403: { description: 'Forbidden' } },
      },
    },
    '/projects': {
      post: {
        tags: ['Projects'],
        summary: 'Create a project (ADMIN or PROJECT_MANAGER)',
        responses: { 201: { description: 'Project created' }, 403: { description: 'Forbidden' } },
      },
    },
    '/workspaces/{workspaceId}/projects': {
      get: {
        tags: ['Projects'],
        summary: 'List projects in a workspace',
        parameters: [{ name: 'workspaceId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Project list' } },
      },
    },
    '/projects/{id}': {
      get: {
        tags: ['Projects'],
        summary: 'Get project details',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Project detail' } },
      },
      patch: {
        tags: ['Projects'],
        summary: 'Update project (ADMIN or PROJECT_MANAGER)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Project updated' } },
      },
      delete: {
        tags: ['Projects'],
        summary: 'Delete project (ADMIN or PROJECT_MANAGER)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Project deleted' } },
      },
    },
    '/tasks': {
      post: {
        tags: ['Tasks, Comments & Activity'],
        summary: 'Create task (ADMIN or PROJECT_MANAGER)',
        responses: { 201: { description: 'Task created' }, 403: { description: 'Forbidden' } },
      },
    },
    '/projects/{projectId}/tasks': {
      get: {
        tags: ['Tasks, Comments & Activity'],
        summary: 'List/search/filter/paginate project tasks',
        parameters: [
          { name: 'projectId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'DONE'] } },
          { name: 'priority', in: 'query', schema: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] } },
          { name: 'overdue', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 100 } },
        ],
        responses: { 200: { description: 'Paginated tasks' } },
      },
    },
    '/tasks/{id}': {
      patch: {
        tags: ['Tasks, Comments & Activity'],
        summary: 'Update task or Kanban position (ADMIN, PM, or assigned DEVELOPER)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Task updated' }, 403: { description: 'Forbidden' } },
      },
      delete: {
        tags: ['Tasks, Comments & Activity'],
        summary: 'Delete task (ADMIN or PROJECT_MANAGER)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Task deleted' } },
      },
    },
    '/tasks/{id}/comments': {
      get: {
        tags: ['Tasks, Comments & Activity'],
        summary: 'List comments for a task',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Comments list' } },
      },
      post: {
        tags: ['Tasks, Comments & Activity'],
        summary: 'Post comment (supports @mentions)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 201: { description: 'Comment added' } },
      },
    },
    '/tasks/{id}/attachments': {
      post: {
        tags: ['Tasks, Comments & Activity'],
        summary: 'Upload file attachment (max 5 MB)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 201: { description: 'Attachment uploaded' } },
      },
    },
    '/tasks/{id}/attachments/{filename}': {
      get: {
        tags: ['Tasks, Comments & Activity'],
        summary: 'Download RBAC-protected task attachment',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'filename', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Attachment file stream' }, 403: { description: 'Forbidden' } },
      },
    },
    '/projects/{projectId}/activity': {
      get: {
        tags: ['Tasks, Comments & Activity'],
        summary: 'Get chronological project activity history',
        parameters: [{ name: 'projectId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Activity logs' } },
      },
    },
    '/ai/summary': {
      post: {
        tags: ['AI Assistant'],
        summary: 'Generate advisory executive project summary (rate limited)',
        responses: { 200: { description: 'Advisory summary' }, 429: { description: 'Rate limit exceeded' } },
      },
    },
    '/ai/task-description': {
      post: {
        tags: ['AI Assistant'],
        summary: 'Draft acceptance criteria & steps from a task title',
        responses: { 200: { description: 'Draft description' } },
      },
    },
    '/ai/prioritize': {
      post: {
        tags: ['AI Assistant'],
        summary: 'Recommend next tasks based on deadlines & dependencies',
        responses: { 200: { description: 'Advisory prioritization' } },
      },
    },
    '/ai/meeting-summary': {
      post: {
        tags: ['AI Assistant'],
        summary: 'Extract decisions & suggested action items from meeting notes',
        responses: { 200: { description: 'Advisory meeting breakdown' } },
      },
    },
    '/notifications': {
      get: {
        tags: ['Notifications & Analytics'],
        summary: 'List user notifications and unread count',
        responses: { 200: { description: 'Notifications list' } },
      },
    },
    '/notifications/{id}/read': {
      patch: {
        tags: ['Notifications & Analytics'],
        summary: 'Mark notification as read',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Notification updated' } },
      },
    },
    '/analytics/{projectId}': {
      get: {
        tags: ['Notifications & Analytics'],
        summary: 'Get project metrics, member stats, and weekly trends',
        parameters: [{ name: 'projectId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Analytics payload' } },
      },
    },
  },
};
