import type { NextFunction, Request, Response } from "express";

// Guards the one action that costs real money (starting a run against a
// real LLM provider) or writes data at all — a single shared key, since
// this service has no concept of separate user accounts.
export function requireApiKey(req: Request, res: Response, next: NextFunction): void {
  const provided = req.header("X-API-Key");
  if (!provided || provided !== process.env.API_KEY) {
    res.status(401).json({ error: "Missing or invalid API key" });
    return;
  }
  next();
}
