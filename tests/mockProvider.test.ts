import { describe, expect, it } from "vitest";
import { MockLlmProvider } from "../src/llm/mockProvider.js";
import { ideationSchema } from "../src/pipeline/ideation.js";
import { prdSchema } from "../src/pipeline/prd.js";
import { tasksSchema } from "../src/pipeline/tasks.js";

const llm = new MockLlmProvider();

describe("MockLlmProvider", () => {
  it("produces schema-conformant ideation output that reflects the idea text", async () => {
    const result = await llm.generateStructured({
      name: "ideation",
      system: "",
      prompt: "Idea: a tool that tracks houseplant watering schedules",
      schema: ideationSchema,
    });
    expect(result.featureIdeas.some((f) => f.includes("houseplant watering schedules"))).toBe(true);
  });

  it("produces schema-conformant PRD output", async () => {
    const result = await llm.generateStructured({
      name: "prd",
      system: "",
      prompt: "Idea: a tool that tracks houseplant watering schedules\n\nIdeation:\n{}",
      schema: prdSchema,
    });
    expect(result.title.length).toBeGreaterThan(0);
  });

  it("produces schema-conformant task output", async () => {
    const result = await llm.generateStructured({
      name: "tasks",
      system: "",
      prompt: "Idea: a tool that tracks houseplant watering schedules\n\nPRD:\n{}",
      schema: tasksSchema,
    });
    expect(result.tasks.length).toBeGreaterThanOrEqual(3);
  });

  it("is deterministic — same input produces the same output", async () => {
    const params = {
      name: "ideation",
      system: "",
      prompt: "Idea: repeatable thing",
      schema: ideationSchema,
    } as const;
    const first = await llm.generateStructured(params);
    const second = await llm.generateStructured(params);
    expect(first).toEqual(second);
  });

  it("rejects an unknown call name", async () => {
    await expect(
      llm.generateStructured({ name: "nonexistent", system: "", prompt: "x", schema: ideationSchema })
    ).rejects.toThrow(/no canned response/);
  });
});
