import cron, { ScheduledTask } from 'node-cron';
import { TaskStatus } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { redis } from '../config/redis';
import { createNotification } from './notification.service';

let deadlineJob: ScheduledTask | null = null;

/**
 * Checks for incomplete tasks whose dueDate falls within the next 24 hours,
 * deduplicates via Redis (or DB fallback), and creates + emits reminder notifications.
 */
export async function checkApproachingDeadlines(): Promise<number> {
  const now = new Date();
  const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const upcomingTasks = await prisma.task.findMany({
    where: {
      status: { not: TaskStatus.DONE },
      assigneeId: { not: null },
      dueDate: {
        gte: now,
        lte: next24Hours,
      },
    },
    select: {
      id: true,
      title: true,
      assigneeId: true,
      dueDate: true,
    },
  });

  let sentCount = 0;

  for (const task of upcomingTasks) {
    if (!task.assigneeId || !task.dueDate) continue;

    const dedupeKey = `reminder:deadline:${task.id}`;
    if (redis.status === 'ready') {
      const acquired = await redis.set(dedupeKey, '1', 'EX', 24 * 60 * 60, 'NX');
      if (!acquired) continue;
    } else {
      const recentReminder = await prisma.notification.findFirst({
        where: {
          userId: task.assigneeId,
          type: 'DEADLINE_REMINDER',
          entityId: task.id,
          createdAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
        },
        select: { id: true },
      });
      if (recentReminder) continue;
    }

    await createNotification({
      userId: task.assigneeId,
      type: 'DEADLINE_REMINDER',
      title: 'Upcoming task deadline',
      message: `"${task.title}" is due on ${task.dueDate.toLocaleDateString()}`,
      entityId: task.id,
    });
    sentCount += 1;
  }

  return sentCount;
}

export function startDeadlineScheduler() {
  if (env.NODE_ENV === 'test' || deadlineJob) {
    return;
  }

  // Runs at the top of every hour
  deadlineJob = cron.schedule('0 * * * *', async () => {
    try {
      const count = await checkApproachingDeadlines();
      if (count > 0) {
        console.log(`[Scheduler] Sent ${count} deadline reminder notification(s)`);
      }
    } catch (err) {
      console.error('[Scheduler] Deadline check failed:', err);
    }
  });

  console.log('Deadline reminder scheduler started (hourly)');
}

export function stopDeadlineScheduler() {
  if (deadlineJob) {
    deadlineJob.stop();
    deadlineJob = null;
  }
}
