import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  Plus,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Project, Workspace } from '../../types';

interface SidebarProps {
  collapsed: boolean;
  isMobileDrawer?: boolean;
  onToggleCollapse: () => void;
  workspaces: Workspace[];
  selectedWorkspaceId: string | null;
  onSelectWorkspace: (workspaceId: string) => void;
  projects: Project[];
  selectedProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  onOpenCreateWorkspace: () => void;
  onOpenWorkspaceSettings: () => void;
  onOpenMembersModal: () => void;
  onOpenCreateProject: () => void;
}

export function Sidebar({
  collapsed,
  isMobileDrawer = false,
  onToggleCollapse,
  workspaces,
  selectedWorkspaceId,
  onSelectWorkspace,
  projects,
  selectedProjectId,
  onSelectProject,
  onOpenCreateWorkspace,
  onOpenWorkspaceSettings,
  onOpenMembersModal,
  onOpenCreateProject,
}: SidebarProps) {
  const location = useLocation();
  const activeWorkspace = workspaces.find((w) => w.id === selectedWorkspaceId);
  const canManageProjects =
    activeWorkspace?.role === 'ADMIN' || activeWorkspace?.role === 'PROJECT_MANAGER';
  const isAdmin = activeWorkspace?.role === 'ADMIN';

  return (
    <aside
      className={`flex h-full flex-col border-r border-app-subtle bg-app-sidebar transition-all duration-200 ${
        isMobileDrawer ? 'w-72 max-w-[82vw]' : collapsed ? 'w-[72px]' : 'w-60'
      }`}
    >
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-app-subtle">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-app-accent text-app-accent-fg shadow-sm">
            <Kanban className="h-4 w-4" />
          </div>
          {!collapsed && (
            <span className="truncate text-base font-bold tracking-tight text-app-primary">
              Kanbrix
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="rounded-md p-1.5 text-app-muted hover:bg-app-elevated hover:text-app-primary"
          title={isMobileDrawer ? 'Close menu' : collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={isMobileDrawer ? 'Close navigation menu' : collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isMobileDrawer ? (
            <X className="h-4 w-4" />
          ) : collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Workspace Switcher */}
      <div className="px-3 pt-4 pb-2">
        {!collapsed ? (
          <div className="flex items-center gap-1.5">
            <select
              id="workspace-select"
              aria-label="Select workspace"
              value={selectedWorkspaceId ?? ''}
              onChange={(e) => onSelectWorkspace(e.target.value)}
              disabled={workspaces.length === 0}
              className="w-full min-w-0 rounded-lg bg-app-elevated px-2.5 py-2 text-sm font-medium text-app-primary focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {workspaces.length === 0 ? (
                <option value="">No workspaces yet</option>
              ) : (
                workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))
              )}
            </select>
            <button
              type="button"
              onClick={onOpenCreateWorkspace}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-app-elevated text-app-secondary hover:text-app-primary transition-colors"
              title="Create new workspace"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div
            className="flex h-9 w-full items-center justify-center rounded-lg bg-app-elevated text-xs font-bold text-app-primary"
            title={activeWorkspace?.name || 'No Workspace'}
          >
            {activeWorkspace ? activeWorkspace.name.slice(0, 2).toUpperCase() : '--'}
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-3">
        <div className="space-y-1">
          <Link
            to="/dashboard"
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              location.pathname === '/dashboard'
                ? 'bg-app-elevated text-app-primary font-semibold'
                : 'text-app-secondary hover:bg-app-elevated/70 hover:text-app-primary'
            }`}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Overview</span>}
          </Link>

          <Link
            to="/analytics"
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              location.pathname === '/analytics'
                ? 'bg-app-elevated text-app-primary font-semibold'
                : 'text-app-secondary hover:bg-app-elevated/70 hover:text-app-primary'
            }`}
          >
            <BarChart3 className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Analytics</span>}
          </Link>

          {activeWorkspace && (
            <button
              type="button"
              onClick={onOpenMembersModal}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-app-secondary hover:bg-app-elevated/70 hover:text-app-primary transition-colors"
            >
              <Users className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Team</span>}
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenWorkspaceSettings}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-app-secondary hover:bg-app-elevated/70 hover:text-app-primary transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Workspace Settings</span>}
            </button>
          )}
        </div>

        {/* Projects List */}
        {!collapsed && activeWorkspace && (
          <div>
            <div className="flex items-center justify-between px-3 mb-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">
                Projects
              </p>
              {canManageProjects && (
                <button
                  type="button"
                  onClick={onOpenCreateProject}
                  className="rounded p-1 text-app-muted hover:bg-app-elevated hover:text-app-primary"
                  title="Create new project"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {projects.length === 0 ? (
              <p className="px-3 text-xs text-app-muted">No projects yet</p>
            ) : (
              <ul className="space-y-1">
                {projects.map((project) => {
                  const isBoardRoute = location.pathname === `/projects/${project.id}`;
                  const isActive = isBoardRoute || project.id === selectedProjectId;
                  return (
                    <li key={project.id}>
                      <button
                        type="button"
                        onClick={() => onSelectProject(project.id)}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                          isActive
                            ? 'bg-app-accent text-app-accent-fg font-medium shadow-sm'
                            : 'text-app-secondary hover:bg-app-elevated/70 hover:text-app-primary'
                        }`}
                      >
                        <FolderKanban className="h-4 w-4 shrink-0 opacity-85" />
                        <span className="truncate flex-1">{project.name}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                            isActive
                              ? 'bg-black/15 dark:bg-white/15'
                              : 'bg-app-elevated text-app-muted'
                          }`}
                        >
                          {project.taskCount}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </nav>
    </aside>
  );
}
