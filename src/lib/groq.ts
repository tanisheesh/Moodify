import "server-only";
import Groq from "groq-sdk";

const STATIC_MODEL_CANDIDATES = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.6-27b",
  "llama-3.3-70b-versatile",
];
const NON_CHAT_MODEL_PATTERN = /whisper|orpheus|guard/;
const MODEL_CACHE_MS = 10 * 60 * 1000;
const MODEL_LIST_TIMEOUT_MS = 4000;
const COMPLETION_TIMEOUT_MS = 20_000;
const MAX_MODEL_ATTEMPTS = 5;

const RETRIABLE_MESSAGE_PARTS = [
  "model_not_found",
  "decommissioned",
  "does not exist",
  "rate_limit",
  "429",
  "404",
  "503",
  "json_validate_failed",
  "timed out",
];

let cachedModels: { ids: string[]; expiresAt: number } | null = null;

function getGroqClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY is not configured. Add GROQ_API_KEY to your environment variables.",
    );
  }
  // The model cascade below already retries, so SDK retries would only add delay.
  return new Groq({ apiKey, maxRetries: 0, timeout: COMPLETION_TIMEOUT_MS });
}

async function resolveCandidateModels(client: Groq): Promise<string[]> {
  if (cachedModels && Date.now() < cachedModels.expiresAt) {
    return cachedModels.ids;
  }

  const preferred = process.env.GROQ_MODEL?.trim();
  const baseList = [
    ...new Set([...(preferred ? [preferred] : []), ...STATIC_MODEL_CANDIDATES]),
  ];

  try {
    const { data } = await client.models.list({
      timeout: MODEL_LIST_TIMEOUT_MS,
    });
    const available = new Set(data.map((model) => model.id));
    if (available.size === 0) return baseList;

    const matched = baseList.filter((id) => available.has(id));
    const discovered = [...available].filter(
      (id) => !matched.includes(id) && !NON_CHAT_MODEL_PATTERN.test(id),
    );
    cachedModels = {
      ids: [...matched, ...discovered],
      expiresAt: Date.now() + MODEL_CACHE_MS,
    };
    return cachedModels.ids;
  } catch {
    // Discovery is an optimisation: the static list still works without it.
    return baseList;
  }
}

export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Model returned invalid JSON.");
  }
}

export function isRetriableGroqError(error: unknown): boolean {
  const message = (
    error instanceof Error ? error.message : String(error)
  ).toLowerCase();
  return RETRIABLE_MESSAGE_PARTS.some((part) => message.includes(part));
}

interface JsonCompletionRequest<T> {
  system: string;
  user: string;
  temperature: number;
  maxTokens: number;
  /** Validates the model output. Throwing moves on to the next model. */
  parse: (json: unknown) => T;
}

/** Runs one JSON completion and falls back across the available models. */
export async function completeJson<T>({
  system,
  user,
  temperature,
  maxTokens,
  parse,
}: JsonCompletionRequest<T>): Promise<T> {
  const client = getGroqClient();
  const models = await resolveCandidateModels(client);
  let lastError: unknown;

  for (const model of models.slice(0, MAX_MODEL_ATTEMPTS)) {
    let content: string | null | undefined;
    try {
      const response = await client.chat.completions.create({
        model,
        temperature,
        max_completion_tokens: maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      });
      content = response.choices[0]?.message?.content;
    } catch (error) {
      if (!isRetriableGroqError(error)) throw error;
      lastError = error;
      continue;
    }

    try {
      if (!content) throw new Error(`Empty response from model ${model}`);
      return parse(extractJsonFromText(content));
    } catch (error) {
      // Another model may still follow the requested shape.
      lastError = error;
    }
  }

  throw lastError ?? new Error("No Groq model is available.");
}
