/**
 * In-process Hold Expiry Worker (ReleaseJob — PA3 3.1.1 / API-MOD / NFR-03)
 * Polls at intervalMs <= 1000ms (default 500ms) so expired holds are released well within <= 5.0s.
 */

export class ReleaseJob {
  constructor({ bookingService, intervalMs = 500, logger = console }) {
    this.bookingService = bookingService;
    this.intervalMs = intervalMs;
    this.logger = logger;
    this.timer = null;
    this.running = false;
  }

  async tick() {
    if (this.running) return null;
    this.running = true;
    try {
      return await this.bookingService.releaseExpiredHolds();
    } catch (err) {
      this.logger.error('[ReleaseJob] Tick failed:', err.message);
      return null;
    } finally {
      this.running = false;
    }
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => {
      void this.tick();
    }, this.intervalMs);
    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
