import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Project, Workspace } from '../../types';

interface SidebarProps {
  collapsed: boolean;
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
      className={`flex flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 transition-all duration-200 ${
        collapsed ? 'w-[72px]' : 'w-60'
      }`}
    >
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800/80">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </div>
          {!collapsed && (
            <span className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
              TeamFlow <span className="text-indigo-600 dark:text-indigo-400">AI</span>
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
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
              className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-100"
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
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500 dark:hover:text-indigo-400"
              title="Create new workspace"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div
            className="flex h-9 w-full items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-indigo-600 dark:bg-slate-800 dark:text-indigo-400"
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
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Overview</span>}
          </Link>

          <Link
            to="/analytics"
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              location.pathname === '/analytics'
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            <BarChart3 className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Analytics</span>}
          </Link>

          {activeWorkspace && (
            <button
              type="button"
              onClick={onOpenMembersModal}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
            >
              <Users className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Team</span>}
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenWorkspaceSettings}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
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
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Projects
              </p>
              {canManageProjects && (
                <button
                  type="button"
                  onClick={onOpenCreateProject}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                  title="Create new project"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {projects.length === 0 ? (
              <p className="px-3 text-xs text-slate-400">No projects yet</p>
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
                            ? 'bg-indigo-600 text-white font-medium shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                        }`}
                      >
                        <FolderKanban className="h-4 w-4 shrink-0 opacity-85" />
                        <span className="truncate flex-1">{project.name}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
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
