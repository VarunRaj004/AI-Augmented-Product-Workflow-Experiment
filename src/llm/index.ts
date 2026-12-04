import { ClaudeLlmProvider } from "./claudeProvider.js";
import { MockLlmProvider } from "./mockProvider.js";
import type { LlmProvider } from "./provider.js";

export type { GenerateStructuredParams, LlmProvider } from "./provider.js";
export { MissingApiKeyError } from "./claudeProvider.js";

// A factory, not a module-level singleton: LLM_PROVIDER must be read at the
// time the caller actually needs a provider, not at import time, so tests
// (and the request-scoped override below) can control it per call.
export function getLlmProvider(): LlmProvider {
  const provider = process.env.LLM_PROVIDER ?? "mock";
  switch (provider) {
    case "mock":
      return new MockLlmProvider();
    case "claude":
      return new ClaudeLlmProvider();
    default:
      throw new Error(`Unknown LLM_PROVIDER "${provider}" — expected "mock" or "claude"`);
  }
}
