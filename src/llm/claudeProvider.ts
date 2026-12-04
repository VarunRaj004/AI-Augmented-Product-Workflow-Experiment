import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { GenerateStructuredParams, LlmProvider } from "./provider.js";

export class MissingApiKeyError extends Error {}

// Tool use, not "please reply with JSON" in the prompt: forcing a specific
// tool call is what actually guarantees Claude's response matches the
// schema's shape, rather than hoping it follows formatting instructions
// buried in prose (which drifts the longer or more nested the schema is).
export class ClaudeLlmProvider implements LlmProvider {
  private readonly client: Anthropic;
  private readonly model: string;

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new MissingApiKeyError("ANTHROPIC_API_KEY is required when LLM_PROVIDER=claude");
    }
    this.client = new Anthropic({ apiKey });
    this.model = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5";
  }

  async generateStructured<T>({ name, system, prompt, schema }: GenerateStructuredParams<T>): Promise<T> {
    const { $schema: _omit, ...inputSchema } = z.toJSONSchema(schema) as Record<string, unknown>;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      system,
      messages: [{ role: "user", content: prompt }],
      tools: [
        {
          name,
          description: `Return the ${name} result in exactly the given structure.`,
          input_schema: inputSchema as Anthropic.Tool.InputSchema,
        },
      ],
      tool_choice: { type: "tool", name },
    });

    const toolUse = response.content.find((block) => block.type === "tool_use");
    if (!toolUse || toolUse.type !== "tool_use") {
      throw new Error(`Claude did not return a tool_use block for "${name}"`);
    }
    return schema.parse(toolUse.input);
  }
}
