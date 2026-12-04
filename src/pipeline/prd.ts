import { z } from "zod";
import type { LlmProvider } from "../llm/provider.js";
import type { Ideation } from "./ideation.js";

export const prdSchema = z.object({
  title: z.string(),
  summary: z.string(),
  problemStatement: z.string(),
  goals: z.array(z.string()).min(2).max(6),
  nonGoals: z.array(z.string()).min(1).max(5),
  userStories: z.array(
    z.object({
      asA: z.string(),
      iWant: z.string(),
      soThat: z.string(),
    })
  ),
  successMetrics: z.array(z.string()).min(2).max(6),
  risks: z.array(z.string()).min(1).max(5),
});

export type Prd = z.infer<typeof prdSchema>;

export async function runPrd(llm: LlmProvider, idea: string, ideation: Ideation): Promise<Prd> {
  return llm.generateStructured({
    name: "prd",
    system:
      "You are a senior product manager. Write a concise PRD from a product idea and its prior ideation output — refine and tighten the ideation, don't just restate it.",
    prompt: `Idea: ${idea}\n\nIdeation:\n${JSON.stringify(
      ideation,
      null,
      2
    )}\n\nWrite a PRD with: title, summary, problem statement, 2-6 goals, 1-5 non-goals, the user stories (refined), 2-6 success metrics, and 1-5 risks.`,
    schema: prdSchema,
  });
}
