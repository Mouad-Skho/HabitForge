import { z } from "zod";
import { HabitFrequency, HabitStatus, PreferredTime } from "@prisma/client";

const scheduledDaysSchema = z.array(z.number().int().min(1).max(7)).max(7);
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

const habitBase = z.object({
  title: z.string().trim().min(2).max(120),
  goal: z.string().trim().min(1).max(500),
  categoryId: z.string().uuid(),
  frequency: z.enum(HabitFrequency),
  scheduledDays: scheduledDaysSchema,
  scheduledTime: timeSchema,
  preferredTime: z.enum(PreferredTime),
});

export const createHabitSchema = habitBase
  .extend({
    frequency: habitBase.shape.frequency.default(HabitFrequency.DAILY),
    scheduledDays: scheduledDaysSchema.default([]),
    scheduledTime: timeSchema.default("09:00"),
  })
  .superRefine((data, ctx) => {
    if (data.frequency === HabitFrequency.DAILY && data.scheduledDays.length > 0) {
      ctx.addIssue({ code: "custom", message: "DAILY habits must not set scheduledDays.", path: ["scheduledDays"] });
    }
    if (data.frequency === HabitFrequency.SELECTED_DAYS && data.scheduledDays.length === 0) {
      ctx.addIssue({ code: "custom", message: "SELECTED_DAYS requires at least one weekday.", path: ["scheduledDays"] });
    }
  });

export const updateHabitSchema = habitBase.partial();

export const listHabitsQuerySchema = z.object({
  status: z.enum(HabitStatus).optional(),
  categoryId: z.string().uuid().optional(),
});

export type CreateHabitInput = z.infer<typeof createHabitSchema>;
export type UpdateHabitInput = z.infer<typeof updateHabitSchema>;
