import OpenAI from "openai";
import { env } from "../config/env.js";
import { DependencyError } from "../shared/errors.js";

let client;

/**
 * Gemini exposes an OpenAI-compatible endpoint, allowing the existing SDK to
 * remain a thin transport while Gemini provides both generation and embeddings.
 */
export function getGeminiClient() {
  if (!env.GEMINI_API_KEY) {
    throw new DependencyError(
      "GEMINI_API_KEY is not configured. Add it to the root .env file before indexing or chatting.",
    );
  }

  client ??= new OpenAI({
    apiKey: env.GEMINI_API_KEY,
    baseURL: env.GEMINI_BASE_URL,
  });
  return client;
}
