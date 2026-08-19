import { z } from "zod";

export const documentIdSchema = z.uuid();

export const chatSchema = z.object({
  question: z.string().trim().min(3).max(2000),
  documentIds: z.array(documentIdSchema).min(1).max(50).optional(),
  topK: z.number().int().min(1).max(20).optional(),
});
