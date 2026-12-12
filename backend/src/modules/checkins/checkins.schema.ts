import { z } from "zod";

const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a YYYY-MM-DD date");

const recordableStatus = z.enum([
  "STARTER_COMPLETED",
  "FULL_COMPLETED",
  "SKIPPED",
  "SCHEDULED_OFF",
]);

export const createCheckInSchema = z.object({
  habitId: z.string(),
  checkInDate: localDate,
  status: recordableStatus,
  skipReason: z.string().trim().max(500).optional(),
  reflectionNote: z.string().trim().max(1000).optional(),
});

export type CreateCheckInInput = z.infer<typeof createCheckInSchema>;
export type CreateCheckInData = Omit<CreateCheckInInput, "habitId">;

export const updateCheckInSchema = z.object({
  status: recordableStatus.optional(),
  skipReason: z.string().trim().max(500).nullable().optional(),
  reflectionNote: z.string().trim().max(1000).nullable().optional(),
});

export type UpdateCheckInInput = z.infer<typeof updateCheckInSchema>;
