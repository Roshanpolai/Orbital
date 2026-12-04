import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { emitToUser } from './socket.service';

export async function listUserNotifications(userId: string) {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  return { notifications, unreadCount };
}

export async function markNotificationAsRead(userId: string, notificationId: string) {
  const existing = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!existing || existing.userId !== userId) {
    throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found');
  }

  const notification = await prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });

  return notification;
}

export async function markAllNotificationsAsRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });

  return { message: 'All notifications marked as read' };
}

export async function createNotification(
  input: {
    userId: string;
    type: string;
    title: string;
    message: string;
    entityId?: string | null;
  },
  tx: Prisma.TransactionClient = prisma
) {
  const created = await tx.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      entityId: input.entityId ?? null,
    },
  });

  // Push real-time notification to the user's Socket.IO room
  emitToUser(input.userId, 'notification:new', { notification: created });

  return created;
}
