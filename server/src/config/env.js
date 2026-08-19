import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

const configDirectory = path.dirname(fileURLToPath(import.meta.url));
const serverDirectory = path.resolve(configDirectory, "../..");
dotenv.config({ path: path.resolve(serverDirectory, "../.env") });

const booleanString = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_BASE_URL: z
    .string()
    .url()
    .default("https://generativelanguage.googleapis.com/v1beta/openai/"),
  GEMINI_CHAT_MODEL: z.string().min(1).default("gemini-3.6-flash"),
  GEMINI_EMBEDDING_MODEL: z.string().min(1).default("gemini-embedding-001"),
  GEMINI_EMBEDDING_BATCH_SIZE: z.coerce.number().int().min(1).max(100).default(100),
  DOCUMENT_STORE_PATH: z.string().default("./data/documents.json"),
  VECTOR_STORE_PATH: z.string().default("./data/vectors.json"),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().max(100).default(10),
  CHUNK_SIZE: z.coerce.number().int().min(200).max(8000).default(1200),
  CHUNK_OVERLAP: z.coerce.number().int().min(0).max(2000).default(200),
  RETRIEVAL_TOP_K: z.coerce.number().int().min(1).max(20).default(5),
  SIMILARITY_THRESHOLD: z.coerce.number().min(-1).max(1).default(0.35),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  TRUST_PROXY: booleanString,
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const issues = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${issues}`);
}

if (result.data.CHUNK_OVERLAP >= result.data.CHUNK_SIZE) {
  throw new Error("CHUNK_OVERLAP must be smaller than CHUNK_SIZE");
}

export const env = Object.freeze({
  ...result.data,
  DOCUMENT_STORE_PATH: path.resolve(serverDirectory, result.data.DOCUMENT_STORE_PATH),
  VECTOR_STORE_PATH: path.resolve(serverDirectory, result.data.VECTOR_STORE_PATH),
  MAX_FILE_SIZE_BYTES: Math.floor(result.data.MAX_FILE_SIZE_MB * 1024 * 1024),
});
