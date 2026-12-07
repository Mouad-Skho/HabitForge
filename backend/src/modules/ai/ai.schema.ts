import { z } from "zod";

export const generateStarterActionSchema = z.object({
  habitId: z.string().uuid("Identifiant d'habitude invalide"),
});

export type GenerateStarterActionInput = z.infer<typeof generateStarterActionSchema>;
