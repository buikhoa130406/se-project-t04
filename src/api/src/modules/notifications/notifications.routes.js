import express from 'express';
import { AppError } from '../booking/booking.service.js';

/**
 * Express Router for API-NTF (UI-11 / FR-30 / NFR-09)
 */
export function createNotificationsRouter({ notificationsService, requireAuth }) {
  const router = express.Router();

  const sendError = (res, err) => {
    const serverNow = notificationsService.getNow().toISOString();
    if (err instanceof AppError) {
      return res.status(err.httpStatus).json({
        error: {
          code: err.code,
          message: err.message,
          ...(err.details !== undefined ? { details: err.details } : {}),
          serverNow,
        },
      });
    }
    return res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Đã xảy ra lỗi hệ thống.',
        serverNow,
      },
    });
  };

  router.get('/notifications', requireAuth, async (req, res) => {
    try {
      const data = await notificationsService.listNotifications(req.user.id, {
        unreadOnly: req.query.unreadOnly,
        page: req.query.page,
        limit: req.query.limit,
      });
      return res.status(200).json(data);
    } catch (err) {
      return sendError(res, err);
    }
  });

  router.patch('/notifications/:notificationId/read', requireAuth, async (req, res) => {
    try {
      const data = await notificationsService.markRead(req.user.id, req.params.notificationId);
      return res.status(200).json(data);
    } catch (err) {
      return sendError(res, err);
    }
  });

  return router;
}
