import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { redis } from '../config/redis';
import { verifyAccessToken } from '../utils/jwt';

let io: SocketIOServer | null = null;

export async function initSocketServer(httpServer: HttpServer): Promise<SocketIOServer> {
  const allowedOrigins = Array.from(
    new Set([env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'])
  );

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  // Attach Redis adapter so Socket.IO broadcasts scale across server instances
  if (redis.status === 'ready') {
    try {
      const pubClient = redis.duplicate();
      const subClient = redis.duplicate();
      pubClient.on('error', (err) => console.warn('Socket Redis pub error:', err.message));
      subClient.on('error', (err) => console.warn('Socket Redis sub error:', err.message));
      io.adapter(createAdapter(pubClient, subClient));
      console.log('Socket.IO Redis adapter attached');
    } catch (err) {
      console.warn(
        'Failed to attach Socket.IO Redis adapter, using in-memory adapter:',
        err instanceof Error ? err.message : err
      );
    }
  }

  // Authenticate every socket connection with JWT
  io.use(async (socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token as string | undefined;
      const headerAuth = socket.handshake.headers.authorization;
      const bearerToken =
        authToken ||
        (headerAuth && headerAuth.startsWith('Bearer ') ? headerAuth.slice(7).trim() : undefined);

      if (!bearerToken) {
        return next(new Error('Authentication token required'));
      }

      const payload = verifyAccessToken(bearerToken);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, name: true, email: true },
      });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.data.user = user;
      next();
    } catch {
      next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as { id: string; name: string; email: string };
    socket.join(`user:${user.id}`);

    socket.on('workspace:join', async (workspaceId: string) => {
      if (typeof workspaceId !== 'string' || !workspaceId) return;
      const member = await prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId,
            userId: user.id,
          },
        },
        select: { id: true },
      });
      if (member) {
        socket.join(`workspace:${workspaceId}`);
      }
    });

    socket.on('workspace:leave', (workspaceId: string) => {
      if (typeof workspaceId !== 'string' || !workspaceId) return;
      socket.leave(`workspace:${workspaceId}`);
    });
  });

  return io;
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  io?.to(`user:${userId}`).emit(event, payload);
}

export function emitToWorkspace(workspaceId: string, event: string, payload: unknown) {
  io?.to(`workspace:${workspaceId}`).emit(event, payload);
}
