import type { z } from "zod";

export interface GenerateStructuredParams<T> {
  /** Stable identifier for this call — the mock provider's lookup key, and the Claude tool name. */
  name: string;
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
}

export interface LlmProvider {
  generateStructured<T>(params: GenerateStructuredParams<T>): Promise<T>;
}
