import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { fetchWorkspaceProjectsApi, fetchWorkspacesApi } from '../../api/workspaces.api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Project, Workspace } from '../../types';
import { ProjectModal } from '../projects/ProjectModal';
import { MembersModal } from '../workspaces/MembersModal';
import { WorkspaceModal } from '../workspaces/WorkspaceModal';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export interface WorkspaceContextOutlet {
  workspaces: Workspace[];
  selectedWorkspace: Workspace | null;
  projects: Project[];
  selectedProject: Project | null;
  isLoadingWorkspaces: boolean;
  isLoadingProjects: boolean;
  openCreateWorkspace: () => void;
  openCreateProject: () => void;
  openMembersModal: () => void;
}

interface AppLayoutProps {
  title: string;
  children: (ctx: WorkspaceContextOutlet) => React.ReactNode;
}

const STORAGE_WS_KEY = 'teamflow_selected_workspace_id';

export function AppLayout({ title, children }: AppLayoutProps) {
  const { user } = useAuth();
  const { isConnected, joinWorkspace, leaveWorkspace } = useSocket();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_WS_KEY)
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(null);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);

  const { data: workspaces = [], isLoading: isLoadingWorkspaces } = useQuery({
    queryKey: ['workspaces'],
    queryFn: fetchWorkspacesApi,
  });

  const activeWorkspaceId =
    workspaces.length === 0
      ? null
      : workspaces.some((w) => w.id === selectedWorkspaceId)
        ? selectedWorkspaceId
        : workspaces[0].id;

  useEffect(() => {
    if (!activeWorkspaceId || !isConnected) return;
    joinWorkspace(activeWorkspaceId);
    return () => {
      leaveWorkspace(activeWorkspaceId);
    };
  }, [activeWorkspaceId, isConnected, joinWorkspace, leaveWorkspace]);

  const { data: projects = [], isLoading: isLoadingProjects } = useQuery({
    queryKey: ['workspace-projects', activeWorkspaceId],
    queryFn: () => fetchWorkspaceProjectsApi(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const activeProjectId =
    projects.length === 0
      ? null
      : projects.some((p) => p.id === selectedProjectId)
        ? selectedProjectId
        : projects[0].id;

  const handleSelectWorkspace = (id: string) => {
    setSelectedWorkspaceId(id);
    localStorage.setItem(STORAGE_WS_KEY, id);
  };

  if (!user) return null;

  const selectedWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? null;
  const selectedProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const openCreateWorkspace = () => {
    setEditingWorkspace(null);
    setWorkspaceModalOpen(true);
  };

  const openWorkspaceSettings = () => {
    if (!selectedWorkspace) return;
    setEditingWorkspace(selectedWorkspace);
    setWorkspaceModalOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-app-base transition-colors">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex">
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          workspaces={workspaces}
          selectedWorkspaceId={activeWorkspaceId}
          onSelectWorkspace={handleSelectWorkspace}
          projects={projects}
          selectedProjectId={activeProjectId}
          onSelectProject={(id) => {
            setSelectedProjectId(id);
            navigate(`/projects/${id}`);
          }}
          onOpenCreateWorkspace={openCreateWorkspace}
          onOpenWorkspaceSettings={openWorkspaceSettings}
          onOpenMembersModal={() => setMembersModalOpen(true)}
          onOpenCreateProject={() => setProjectModalOpen(true)}
        />
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 flex max-w-[82vw]">
            <Sidebar
              collapsed={false}
              isMobileDrawer
              onToggleCollapse={() => setMobileMenuOpen(false)}
              workspaces={workspaces}
              selectedWorkspaceId={activeWorkspaceId}
              onSelectWorkspace={handleSelectWorkspace}
              projects={projects}
              selectedProjectId={activeProjectId}
              onSelectProject={(id) => {
                setSelectedProjectId(id);
                setMobileMenuOpen(false);
                navigate(`/projects/${id}`);
              }}
              onOpenCreateWorkspace={() => {
                setMobileMenuOpen(false);
                openCreateWorkspace();
              }}
              onOpenWorkspaceSettings={() => {
                setMobileMenuOpen(false);
                openWorkspaceSettings();
              }}
              onOpenMembersModal={() => {
                setMobileMenuOpen(false);
                setMembersModalOpen(true);
              }}
              onOpenCreateProject={() => {
                setMobileMenuOpen(false);
                setProjectModalOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0 overflow-x-hidden">
        <Header
          title={title}
          user={user}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8">
          {children({
            workspaces,
            selectedWorkspace,
            projects,
            selectedProject,
            isLoadingWorkspaces,
            isLoadingProjects,
            openCreateWorkspace,
            openCreateProject: () => setProjectModalOpen(true),
            openMembersModal: () => setMembersModalOpen(true),
          })}
        </main>
      </div>

      {/* Workspace, Members & Project Modals */}
      <WorkspaceModal
        open={workspaceModalOpen}
        onClose={() => setWorkspaceModalOpen(false)}
        workspace={editingWorkspace}
        onSaved={(ws) => handleSelectWorkspace(ws.id)}
        onDeleted={(deletedId) => {
          if (selectedWorkspaceId === deletedId) {
            localStorage.removeItem(STORAGE_WS_KEY);
            setSelectedWorkspaceId(null);
            navigate('/dashboard');
          }
        }}
      />

      <MembersModal
        open={membersModalOpen}
        onClose={() => setMembersModalOpen(false)}
        workspace={selectedWorkspace}
      />

      {selectedWorkspace && (
        <ProjectModal
          open={projectModalOpen}
          onClose={() => setProjectModalOpen(false)}
          workspaceId={selectedWorkspace.id}
          onCreated={(created) => {
            setSelectedProjectId(created.id);
            navigate(`/projects/${created.id}`);
          }}
        />
      )}
    </div>
  );
}
