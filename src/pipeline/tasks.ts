import { z } from "zod";
import type { LlmProvider } from "../llm/provider.js";
import type { Prd } from "./prd.js";

export const taskSchema = z.object({
  title: z.string(),
  description: z.string(),
  acceptanceCriteria: z.array(z.string()).min(1).max(6),
  priority: z.enum(["low", "medium", "high"]),
  estimate: z.enum(["XS", "S", "M", "L", "XL"]),
});

export const tasksSchema = z.object({
  tasks: z.array(taskSchema).min(3).max(15),
});

export type Tasks = z.infer<typeof tasksSchema>;

export async function runTasks(llm: LlmProvider, idea: string, prd: Prd): Promise<Tasks> {
  return llm.generateStructured({
    name: "tasks",
    system:
      "You are a tech lead. Break a PRD into actionable engineering tickets — concrete enough that an engineer could pick one up and start work.",
    prompt: `Idea: ${idea}\n\nPRD:\n${JSON.stringify(
      prd,
      null,
      2
    )}\n\nBreak this into 3-15 tickets, each with a title, description, acceptance criteria, priority (low/medium/high), and a T-shirt size estimate (XS/S/M/L/XL).`,
    schema: tasksSchema,
  });
}
