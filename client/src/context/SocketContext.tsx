import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import { getAccessToken } from '../api/client';
import { NotificationItem } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface SocketContextValue {
  isConnected: boolean;
  joinWorkspace: (workspaceId: string) => void;
  leaveWorkspace: (workspaceId: string) => void;
}

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!user || !token) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }

    const socket = io('/', {
      auth: { token },
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('notification:new', (payload: { notification?: NotificationItem }) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (payload?.notification?.message) {
        showToast('info', payload.notification.message);
      }
    });

    socket.on('task:changed', (payload: { projectId?: string; taskId?: string }) => {
      if (payload?.projectId) {
        queryClient.invalidateQueries({ queryKey: ['project-tasks', payload.projectId] });
        queryClient.invalidateQueries({ queryKey: ['project-analytics', payload.projectId] });
        queryClient.invalidateQueries({ queryKey: ['project-activity', payload.projectId] });
      }
      if (payload?.taskId) {
        queryClient.invalidateQueries({ queryKey: ['task-activity', payload.taskId] });
      }
    });

    socket.on('comment:created', (payload: { taskId?: string }) => {
      if (payload?.taskId) {
        queryClient.invalidateQueries({ queryKey: ['task-comments', payload.taskId] });
        queryClient.invalidateQueries({ queryKey: ['task-activity', payload.taskId] });
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [user, queryClient, showToast]);

  const joinWorkspace = useCallback((workspaceId: string) => {
    socketRef.current?.emit('workspace:join', workspaceId);
  }, []);

  const leaveWorkspace = useCallback((workspaceId: string) => {
    socketRef.current?.emit('workspace:leave', workspaceId);
  }, []);

  return (
    <SocketContext.Provider
      value={{ isConnected: Boolean(user) && isConnected, joinWorkspace, leaveWorkspace }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return ctx;
}
