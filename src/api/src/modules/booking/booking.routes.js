import express from 'express';
import { AppError } from './booking.service.js';

/**
 * Express Router for API-HOLD & API-BOOK (PA5-05)
 * Expects authMiddleware to attach req.user = { id, role }.
 */
export function createBookingRouter({ bookingService, requireAuth }) {
  const router = express.Router();

  const sendError = (res, err) => {
    const serverNow = bookingService.getNow().toISOString();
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

  router.post('/holds', requireAuth, async (req, res) => {
    try {
      const { facilityId, selections } = req.body || {};
      const idempotencyKey = req.header('Idempotency-Key') || null;
      const result = await bookingService.createHold(
        req.user.id,
        req.user.role,
        facilityId,
        selections,
        false,
        { idempotencyKey, path: '/api/v1/holds' }
      );
      return res.status(result.httpStatus).json(result.body);
    } catch (err) {
      return sendError(res, err);
    }
  });

  router.get('/holds/active', requireAuth, async (req, res) => {
    try {
      const holdId = req.query.holdId || undefined;
      const data = await bookingService.getActiveHold(req.user.id, { holdId });
      return res.status(200).json(data);
    } catch (err) {
      return sendError(res, err);
    }
  });

  router.get('/holds/:holdId', requireAuth, async (req, res) => {
    try {
      const data = await bookingService.getHoldById(req.user.id, req.params.holdId);
      return res.status(200).json(data);
    } catch (err) {
      return sendError(res, err);
    }
  });

  router.post('/holds/:holdId/heartbeat', requireAuth, async (req, res) => {
    try {
      const data = await bookingService.recordHeartbeat(req.user.id, req.params.holdId);
      return res.status(200).json(data);
    } catch (err) {
      return sendError(res, err);
    }
  });

  router.post('/holds/:holdId/release', requireAuth, async (req, res) => {
    try {
      const result = await bookingService.releaseHold(req.user.id, req.params.holdId);
      return res.status(result.httpStatus).json(result.body);
    } catch (err) {
      return sendError(res, err);
    }
  });

  router.post('/holds/:holdId/confirm', requireAuth, async (req, res) => {
    try {
      const idempotencyKey = req.header('Idempotency-Key') || null;
      const result = await bookingService.confirmBooking(req.user.id, req.params.holdId, false, {
        idempotencyKey,
        path: `/api/v1/holds/${req.params.holdId}/confirm`,
      });
      return res.status(result.httpStatus).json(result.body);
    } catch (err) {
      return sendError(res, err);
    }
  });

  router.get('/bookings', requireAuth, async (req, res) => {
    try {
      const data = await bookingService.listMyBookings(req.user.id);
      return res.status(200).json(data);
    } catch (err) {
      return sendError(res, err);
    }
  });

  router.get('/bookings/:bookingId', requireAuth, async (req, res) => {
    try {
      const data = await bookingService.getBookingDetail(req.user.id, req.params.bookingId);
      return res.status(200).json(data);
    } catch (err) {
      return sendError(res, err);
    }
  });

  router.post('/bookings/:bookingId/cancel', requireAuth, async (req, res) => {
    try {
      const reason = req.body?.reason ?? null;
      const data = await bookingService.cancelBookingByPlayer(req.user.id, req.params.bookingId, reason);
      return res.status(200).json(data);
    } catch (err) {
      return sendError(res, err);
    }
  });

  return router;
}
