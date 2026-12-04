import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const API_KEY = process.env.API_KEY!;

describe("workflow-run rate limit", () => {
  const original = process.env.RUN_RATE_LIMIT_MAX;
  beforeAll(() => {
    process.env.RUN_RATE_LIMIT_MAX = "2";
  });
  afterAll(() => {
    process.env.RUN_RATE_LIMIT_MAX = original;
  });

  it("blocks requests past the configured limit", async () => {
    // Built after RUN_RATE_LIMIT_MAX is set: createWorkflowsRouter() is a
    // factory precisely so a fresh limiter reads the current env, same
    // lesson as the url-shortener project's rate limiter bug.
    const app = createApp();
    const first = await request(app).post("/workflows").set("X-API-Key", API_KEY).send({ idea: "idea one" });
    const second = await request(app).post("/workflows").set("X-API-Key", API_KEY).send({ idea: "idea two" });
    const third = await request(app).post("/workflows").set("X-API-Key", API_KEY).send({ idea: "idea three" });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(third.status).toBe(429);
  });
});
