import type { GenerateStructuredParams, LlmProvider } from "./provider.js";

function extractIdea(prompt: string): string {
  const match = prompt.match(/^Idea: (.+)$/m);
  return match ? match[1].trim() : "the product";
}

function titleCase(words: string): string {
  return words.replace(/\b\w/g, (c) => c.toUpperCase());
}

type MockGenerator = (prompt: string) => unknown;

// Keyed by call name (see src/pipeline/*.ts), not schema-driven: each
// pipeline stage gets a deterministic response built from the actual idea
// text, not random schema-shaped noise, so a mock run still reads as a
// coherent (if generic) PRD/task list rather than placeholder garbage.
const generators: Record<string, MockGenerator> = {
  // Idea text is caller-supplied free-form prose (often a noun phrase like
  // "a tool that tracks X", not a bare verb) — every template below treats
  // it as a standalone clause ("I want: <idea>", "Idea: <idea>.") rather
  // than splicing it into a hand-built sentence ("I want to <idea>"),
  // which reads badly the moment the idea isn't phrased as a verb.
  ideation: (prompt) => {
    const idea = extractIdea(prompt);
    return {
      problemStatement: `Right now, users have no good way to get this done: ${idea}.`,
      targetUsers: ["early adopters", "power users", "team leads"],
      userStories: [
        { asA: "user", iWant: idea, soThat: "I save time and effort" },
        { asA: "returning user", iWant: "to pick up where I left off", soThat: "I don't repeat work" },
        { asA: "team lead", iWant: "visibility into usage", soThat: "I can track adoption" },
      ],
      featureIdeas: [
        `Core flow for: ${idea}`,
        "Guided first-run onboarding",
        "Usage dashboard",
        "Notifications for key events",
      ],
    };
  },

  prd: (prompt) => {
    const idea = extractIdea(prompt);
    return {
      title: titleCase(idea.split(" ").slice(0, 6).join(" ")),
      summary: `Idea: ${idea}.`,
      problemStatement: `Without this, users currently have no good way to get this done: ${idea}.`,
      goals: [`Deliver on the idea: ${idea}`, "Ship a usable first version quickly"],
      nonGoals: ["Supporting every edge case on day one"],
      userStories: [{ asA: "user", iWant: idea, soThat: "I save time and effort" }],
      successMetrics: ["Weekly active users", "Task completion rate"],
      risks: ["Scope creep", "Success metrics are unclear without real usage data"],
    };
  },

  tasks: (prompt) => {
    const idea = extractIdea(prompt);
    return {
      tasks: [
        {
          title: `Build the core flow for: ${idea}`,
          description: "Implement the primary user-facing flow end to end.",
          acceptanceCriteria: ["A user can complete the core flow without errors"],
          priority: "high",
          estimate: "M",
        },
        {
          title: "Add a guided first-run onboarding flow",
          description: "Walk a new user through the core flow the first time they arrive.",
          acceptanceCriteria: ["A first-time user sees the walkthrough exactly once"],
          priority: "medium",
          estimate: "S",
        },
        {
          title: "Add a basic usage dashboard",
          description: "Surface at least one real usage metric to the user.",
          acceptanceCriteria: ["The dashboard renders live data, not placeholders"],
          priority: "low",
          estimate: "M",
        },
      ],
    };
  },
};

export class MockLlmProvider implements LlmProvider {
  async generateStructured<T>({ name, prompt, schema }: GenerateStructuredParams<T>): Promise<T> {
    const generator = generators[name];
    if (!generator) {
      throw new Error(`MockLlmProvider has no canned response for "${name}"`);
    }
    // Validating through the real schema (not just returning the literal)
    // means a prompt/schema change that the mock forgot to follow fails
    // loudly here, in a free offline call, instead of surfacing only when
    // someone eventually runs it against the real Claude provider.
    return schema.parse(generator(prompt));
  }
}
