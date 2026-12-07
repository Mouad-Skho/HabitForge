import { z } from "zod";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const createHabitSchema = z.object({
  title: z.string().trim().min(1, "Titre requis").max(120),
  goal: z.string().trim().min(1, "Objectif requis").max(500),
  frequency: z.enum(["DAILY", "SELECTED_DAYS"]).default("DAILY"),
  scheduledDays: z.array(z.number().int().min(1).max(7)).default([]),
  scheduledTime: z.string().regex(timeRegex, "Heure invalide (HH:mm)").default("08:00"),
  preferredTime: z.enum(["MORNING", "AFTERNOON", "EVENING"]).default("MORNING"),
  categoryId: z.string().uuid().optional(),
});

export const updateHabitSchema = z.object({
  title: z.string().trim().min(1, "Titre requis").max(120).optional(),
  goal: z.string().trim().min(1, "Objectif requis").max(500).optional(),
  frequency: z.enum(["DAILY", "SELECTED_DAYS"]).optional(),
  scheduledDays: z.array(z.number().int().min(1).max(7)).optional(),
  scheduledTime: z.string().regex(timeRegex, "Heure invalide (HH:mm)").optional(),
  preferredTime: z.enum(["MORNING", "AFTERNOON", "EVENING"]).optional(),
  categoryId: z.string().uuid().optional(),
});

export const checkInSchema = z.object({
  status: z.enum(["STARTER_COMPLETED", "FULL_COMPLETED", "MISSED", "SKIPPED"]),
  reflectionNote: z.string().trim().max(1000).optional(),
  skipReason: z.string().trim().max(500).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide (YYYY-MM-DD)")
    .optional(),
});

export type CreateHabitInput = z.infer<typeof createHabitSchema>;
export type UpdateHabitInput = z.infer<typeof updateHabitSchema>;
export type CheckInInput = z.infer<typeof checkInSchema>;
