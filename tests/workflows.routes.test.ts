import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const API_KEY = process.env.API_KEY!;
const app = createApp();

describe("POST /workflows", () => {
  it("runs the full pipeline and returns a completed run", async () => {
    const res = await request(app)
      .post("/workflows")
      .set("X-API-Key", API_KEY)
      .send({ idea: "a tool that tracks houseplant watering schedules" });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("completed");
    expect(res.body.idea).toBe("a tool that tracks houseplant watering schedules");
    expect(res.body.provider).toBe("mock");
    expect(res.body.ideation.featureIdeas.length).toBeGreaterThan(0);
    expect(res.body.prd.title.length).toBeGreaterThan(0);
    expect(res.body.tasks.tasks.length).toBeGreaterThanOrEqual(3);
  });

  it("rejects requests without an API key (401)", async () => {
    const res = await request(app).post("/workflows").send({ idea: "something" });
    expect(res.status).toBe(401);
  });

  it("rejects requests with the wrong API key (401)", async () => {
    const res = await request(app).post("/workflows").set("X-API-Key", "wrong").send({ idea: "something" });
    expect(res.status).toBe(401);
  });

  it("rejects an idea that's too short (400)", async () => {
    const res = await request(app).post("/workflows").set("X-API-Key", API_KEY).send({ idea: "ab" });
    expect(res.status).toBe(400);
  });

  it("rejects a missing idea field (400)", async () => {
    const res = await request(app).post("/workflows").set("X-API-Key", API_KEY).send({});
    expect(res.status).toBe(400);
  });

  describe("when LLM_PROVIDER is misconfigured", () => {
    afterEach(() => {
      process.env.LLM_PROVIDER = "mock";
    });

    it("returns 503 instead of starting a run that can never succeed", async () => {
      process.env.LLM_PROVIDER = "claude";
      delete process.env.ANTHROPIC_API_KEY;

      const res = await request(app).post("/workflows").set("X-API-Key", API_KEY).send({ idea: "something real" });
      expect(res.status).toBe(503);
      expect(res.body.error).toMatch(/ANTHROPIC_API_KEY/);
    });
  });
});

describe("GET /workflows and /workflows/:id", () => {
  it("lists a run it just created and can fetch it by id", async () => {
    const created = await request(app)
      .post("/workflows")
      .set("X-API-Key", API_KEY)
      .send({ idea: "a budgeting app for students" });

    const list = await request(app).get("/workflows");
    expect(list.status).toBe(200);
    expect(list.body.items.some((r: { id: string }) => r.id === created.body.id)).toBe(true);

    const single = await request(app).get(`/workflows/${created.body.id}`);
    expect(single.status).toBe(200);
    expect(single.body.id).toBe(created.body.id);
  });

  it("returns 404 for an unknown id", async () => {
    const res = await request(app).get("/workflows/00000000-0000-0000-0000-000000000000");
    expect(res.status).toBe(404);
  });

  it("rejects a malformed cursor (400)", async () => {
    const res = await request(app).get("/workflows?cursor=not-a-uuid");
    expect(res.status).toBe(400);
  });
});
