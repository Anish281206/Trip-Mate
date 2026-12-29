import { z } from "zod";

export const chatRequestSchema = z.object({
  chatId: z.string().uuid().optional().nullable(),
  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(4000, "Message is too long (max 4000 characters)."),
});

export const renameChatSchema = z.object({
  title: z.string().trim().min(1).max(100),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
