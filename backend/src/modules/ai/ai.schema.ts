import { z } from "zod";

export const generateStarterActionSchema = z.object({
  habitId: z.string().uuid("Identifiant d'habitude invalide"),
});

export type GenerateStarterActionInput = z.infer<typeof generateStarterActionSchema>;

export const coachChatSchema = z.object({
  message: z.string().trim().min(1, "Le message est requis.").max(2000, "Message trop long."),
  history: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(2000),
  })).max(10),
});

export type CoachChatInput = z.infer<typeof coachChatSchema>;
