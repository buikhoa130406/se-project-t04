import { useEffect, useRef, useState } from 'react';

export const HOLD_DURATION_MS = 5 * 60 * 1000;
export const HEARTBEAT_INTERVAL_MS = 10 * 1000;
export const RELEASE_POLL_INTERVAL_MS = 1000;
export const RELEASE_OVERDUE_MS = 5 * 1000;

/**
 * Offset between server and client clocks (server − client). The countdown never trusts the
 * client clock alone (TC-124): remaining = expiresAt − (clientNow + offset).
 * The midpoint of the request round trip approximates when serverNow was produced.
 */
export function computeClockOffset(
  serverNow,
  requestStartedAtMs,
  responseReceivedAtMs = requestStartedAtMs,
) {
  const serverMs = new Date(serverNow).getTime();
  if (Number.isNaN(serverMs)) return 0;
  const midpoint = requestStartedAtMs + (responseReceivedAtMs - requestStartedAtMs) / 2;
  return serverMs - midpoint;
}

export function estimateServerNowMs(offsetMs, clientNowMs = Date.now()) {
  return clientNowMs + offsetMs;
}

/** Remaining milliseconds until the fixed server expiry; never negative and never reset on reload. */
export function remainingMs(expiresAt, offsetMs, clientNowMs = Date.now()) {
  const expiresMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expiresMs)) return 0;
  return Math.max(0, expiresMs - estimateServerNowMs(offsetMs, clientNowMs));
}

/**
 * Milliseconds elapsed past the fixed server expiry according to calibrated server time.
 * Used to detect when release is overdue (> 5 seconds beyond expiresAt per PA3 API-HOLD).
 */
export function overdueMs(expiresAt, offsetMs, clientNowMs = Date.now()) {
  const expiresMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expiresMs)) return 0;
  return Math.max(0, estimateServerNowMs(offsetMs, clientNowMs) - expiresMs);
}

export function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Maps the PA3 hold status/releaseState pair and calibrated server timing to the UI-07 phase.
 * - ACTIVE/None (remaining > 0) → active
 * - ACTIVE/None (remaining === 0, overdue <= 5000 ms) → expired (Confirm disabled, poll hold)
 * - EXPIRED/Releasing (overdue <= 5000 ms) → releasing (Confirm disabled, poll hold)
 * - EXPIRED/ReleaseFailed OR unconfirmed/unreleased hold with overdue > 5000 ms → releaseFailed
 *   (show error, stay on UI-07, continue blocking reselection until Released)
 * - RELEASED/Released → released (unlock return to UI-06 and reload availability)
 * - CONFIRMED/None → confirmed (show confirmation instead of release)
 */
export function deriveHoldPhase(hold, remaining, overdue = 0) {
  if (!hold) return 'loading';
  const { status, releaseState } = hold;
  if (status === 'CONFIRMED') return 'confirmed';
  if (status === 'RELEASED' || releaseState === 'Released') return 'released';
  if (releaseState === 'ReleaseFailed') return 'releaseFailed';
  if (
    (status === 'ACTIVE' || status === 'EXPIRED' || releaseState === 'Releasing') &&
    overdue > RELEASE_OVERDUE_MS
  ) {
    return 'releaseFailed';
  }
  if (status === 'EXPIRED' || releaseState === 'Releasing') return 'releasing';
  if (status === 'ACTIVE') return remaining > 0 ? 'active' : 'expired';
  return 'unknown';
}

/** Re-renders every 250 ms with both server-anchored remaining and overdue milliseconds. */
export function useHoldTiming(expiresAt, offsetMs) {
  const [now, setNow] = useState(() => Date.now());
  const timer = useRef(null);

  useEffect(() => {
    if (!expiresAt) return undefined;
    setNow(Date.now());
    timer.current = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer.current);
  }, [expiresAt, offsetMs]);

  if (!expiresAt) return { remaining: 0, overdue: 0 };
  return {
    remaining: remainingMs(expiresAt, offsetMs, now),
    overdue: overdueMs(expiresAt, offsetMs, now),
  };
}

/** Backward-compatible countdown hook returning remaining milliseconds. */
export function useHoldCountdown(expiresAt, offsetMs) {
  return useHoldTiming(expiresAt, offsetMs).remaining;
}
