import { z } from "zod";

export const createStarterActionSchema = z.object({
  actionText: z.string().trim().min(1).max(300),
  explanation: z.string().trim().max(1000).optional(),
  nextStep: z.string().trim().max(300).optional(),
  durationMinutes: z.number().int().min(1).max(15).default(2),
});

export type CreateStarterActionInput = z.infer<typeof createStarterActionSchema>;
