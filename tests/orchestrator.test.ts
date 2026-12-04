import { randomUUID } from "crypto";
import { describe, expect, it } from "vitest";
import { MockLlmProvider } from "../src/llm/mockProvider.js";
import type { GenerateStructuredParams, LlmProvider } from "../src/llm/provider.js";
import { findRunById } from "../src/models/workflowRuns.repo.js";
import { runWorkflow } from "../src/pipeline/orchestrator.js";

// Fails on a chosen stage name, succeeds (via the real mock) on every
// other — lets a test force a failure at a specific point in the pipeline
// without needing a flaky real provider.
class FailingAtProvider implements LlmProvider {
  constructor(private readonly failOn: string) {}
  private readonly mock = new MockLlmProvider();

  async generateStructured<T>(params: GenerateStructuredParams<T>): Promise<T> {
    if (params.name === this.failOn) {
      throw new Error(`simulated failure at ${this.failOn}`);
    }
    return this.mock.generateStructured(params);
  }
}

describe("runWorkflow", () => {
  it("runs all three stages and marks the run completed", async () => {
    const id = randomUUID();
    await runWorkflow(id, new MockLlmProvider(), "a recipe-sharing app for home cooks", "mock");

    const run = await findRunById(id);
    expect(run?.status).toBe("completed");
    expect(run?.ideation).not.toBeNull();
    expect(run?.prd).not.toBeNull();
    expect(run?.tasks).not.toBeNull();
    expect(run?.completedAt).not.toBeNull();
  });

  it("persists partial progress and the failed stage when prd fails", async () => {
    const id = randomUUID();
    await expect(runWorkflow(id, new FailingAtProvider("prd"), "an idea", "mock")).rejects.toThrow(
      "simulated failure at prd"
    );

    const run = await findRunById(id);
    expect(run?.status).toBe("failed");
    expect(run?.failedStage).toBe("prd");
    expect(run?.error).toContain("simulated failure at prd");
    // ideation ran and was saved before prd failed; prd/tasks never did
    expect(run?.ideation).not.toBeNull();
    expect(run?.prd).toBeNull();
    expect(run?.tasks).toBeNull();
  });

  it("fails immediately on the first stage without ever touching prd/tasks", async () => {
    const id = randomUUID();
    await expect(runWorkflow(id, new FailingAtProvider("ideation"), "an idea", "mock")).rejects.toThrow();

    const run = await findRunById(id);
    expect(run?.failedStage).toBe("ideation");
    expect(run?.ideation).toBeNull();
  });
});
