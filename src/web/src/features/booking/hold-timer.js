import { useEffect, useRef, useState } from 'react';

export const HOLD_DURATION_MS = 5 * 60 * 1000;
export const HEARTBEAT_INTERVAL_MS = 10 * 1000;
export const RELEASE_POLL_INTERVAL_MS = 1000;

/**
 * Offset between server and client clocks (server − client). The countdown never trusts the
 * client clock alone (TC-124): remaining = expiresAt − (clientNow + offset).
 * The midpoint of the request round trip approximates when serverNow was produced.
 */
export function computeClockOffset(serverNow, requestStartedAtMs, responseReceivedAtMs = requestStartedAtMs) {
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

export function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Maps the PA3 hold status/releaseState pair to the UI-07 phase.
 * ACTIVE/None → active (confirm allowed only while remaining > 0)
 * EXPIRED/Releasing → releasing (Confirm disabled, poll the same hold)
 * EXPIRED/ReleaseFailed → releaseFailed (show error, stay on UI-07)
 * RELEASED/Released → released (return to UI-06 and reload availability)
 * CONFIRMED/None → confirmed (show confirmation instead of release)
 */
export function deriveHoldPhase(hold, remaining) {
  if (!hold) return 'loading';
  const { status, releaseState } = hold;
  if (status === 'CONFIRMED') return 'confirmed';
  if (status === 'RELEASED' || releaseState === 'Released') return 'released';
  if (releaseState === 'ReleaseFailed') return 'releaseFailed';
  if (status === 'EXPIRED' || releaseState === 'Releasing') return 'releasing';
  if (status === 'ACTIVE') return remaining > 0 ? 'active' : 'expired';
  return 'unknown';
}

/** Re-renders every 250 ms with the server-anchored remaining time. */
export function useHoldCountdown(expiresAt, offsetMs) {
  const [now, setNow] = useState(() => Date.now());
  const timer = useRef(null);

  useEffect(() => {
    if (!expiresAt) return undefined;
    setNow(Date.now());
    timer.current = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer.current);
  }, [expiresAt, offsetMs]);

  return expiresAt ? remainingMs(expiresAt, offsetMs, now) : 0;
}
