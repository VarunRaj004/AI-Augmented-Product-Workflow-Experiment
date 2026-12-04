import rateLimit from "express-rate-limit";

// A factory, not a module-level singleton: RUN_RATE_LIMIT_MAX must be read
// at the time createApp() builds the router, not at module-import time —
// Node caches a module after its first import, so a limiter built once at
// import time would silently keep whatever limit was set on that first
// import, ignoring any later env change (this bit a near-identical
// url-shortener project before the fix of making the router a factory too).
export function createRunRateLimit() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.RUN_RATE_LIMIT_MAX ?? 20),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many workflow runs. Try again later." },
  });
}
