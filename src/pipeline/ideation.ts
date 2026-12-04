import { z } from "zod";
import type { LlmProvider } from "../llm/provider.js";

export const ideationSchema = z.object({
  problemStatement: z.string(),
  targetUsers: z.array(z.string()).min(1).max(6),
  userStories: z
    .array(
      z.object({
        asA: z.string(),
        iWant: z.string(),
        soThat: z.string(),
      })
    )
    .min(3)
    .max(8),
  featureIdeas: z.array(z.string()).min(3).max(10),
});

export type Ideation = z.infer<typeof ideationSchema>;

export async function runIdeation(llm: LlmProvider, idea: string): Promise<Ideation> {
  return llm.generateStructured({
    name: "ideation",
    system:
      "You are a senior product manager. Expand a one-line product idea into structured ideation output: a clear problem statement, the target users, a handful of user stories, and some feature ideas.",
    prompt: `Idea: ${idea}\n\nExpand this into a problem statement, 1-6 target user types, 3-8 user stories (as a / I want / so that), and 3-10 feature ideas.`,
    schema: ideationSchema,
  });
}
