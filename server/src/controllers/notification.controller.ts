import { NextFunction, Request, Response } from 'express';
import * as notificationService from '../services/notification.service';

export async function listNotifications(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await notificationService.listUserNotifications(req.user!.id);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function markAsRead(req: Request, res: Response, next: NextFunction) {
  try {
    const notificationId = req.params.id as string;
    const notification = await notificationService.markNotificationAsRead(
      req.user!.id,
      notificationId
    );
    res.json({ notification });
  } catch (error) {
    next(error);
  }
}

export async function markAllAsRead(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await notificationService.markAllNotificationsAsRead(req.user!.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
