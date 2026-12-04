import type { LlmProvider } from "../llm/provider.js";
import { createRun, setFailed, setIdeation, setPrd, setTasksAndComplete } from "../models/workflowRuns.repo.js";
import { runIdeation } from "./ideation.js";
import { runPrd } from "./prd.js";
import { runTasks } from "./tasks.js";

// The id is supplied by the caller (not generated here) so the caller can
// always look up the run record afterwards — including when this throws,
// which it does on purpose, after persisting exactly which stage failed.
export async function runWorkflow(id: string, llm: LlmProvider, idea: string, providerName: string): Promise<void> {
  await createRun({ id, idea, provider: providerName });

  let stage = "ideation";
  try {
    const ideation = await runIdeation(llm, idea);
    await setIdeation(id, ideation);

    stage = "prd";
    const prd = await runPrd(llm, idea, ideation);
    await setPrd(id, prd);

    stage = "tasks";
    const tasks = await runTasks(llm, idea, prd);
    await setTasksAndComplete(id, tasks);
  } catch (err) {
    await setFailed(id, stage, err instanceof Error ? err.message : String(err));
    throw err;
  }
}
