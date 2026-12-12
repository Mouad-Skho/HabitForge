import { DateTime } from "luxon";
import { prisma } from "../../config/prisma.js";
import {
  assertHabitOwner,
  ForbiddenError,
  NotFoundError,
} from "../../domain/permissions/access-policy.js";
import { isCheckInEditable } from "../../domain/checkins/checkin-window.js";
import type { ScheduleConfig } from "../../domain/scheduling/occurrence.js";
import type { CreateCheckInData, UpdateCheckInInput } from "./checkins.schema.js";

export class ConflictError extends Error {
  status = 409;
  code = "CONFLICT";
  constructor(message = "Resource already exists.") {
    super(message);
    this.name = "ConflictError";
  }
}

function toDbDate(localDate: string): Date {
  return new Date(`${localDate}T00:00:00.000Z`);
}

function fromDbDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

async function loadSchedule(userId: string, habitId: string): Promise<ScheduleConfig> {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, deletedAt: null },
    select: {
      userId: true,
      frequency: true,
      scheduledDays: true,
      scheduledTime: true,
      user: { select: { timezone: true } },
    },
  });
  if (!habit) throw new NotFoundError("Habit not found.");
  if (habit.userId !== userId) throw new ForbiddenError("You do not own this habit.");
  return {
    frequency: habit.frequency,
    scheduledDays: habit.scheduledDays,
    scheduledTime: {
      hour: habit.scheduledTime.getUTCHours(),
      minute: habit.scheduledTime.getUTCMinutes(),
    },
    timezone: habit.user.timezone,
  };
}

export async function listCheckIns(userId: string, habitId: string) {
  await assertHabitOwner(userId, habitId);
  const config = await loadSchedule(userId, habitId);
  const now = DateTime.utc();
  const rows = await prisma.checkIn.findMany({
    where: { habitId },
    orderBy: { checkInDate: "desc" },
  });
  return rows.map((row) => ({
    ...row,
    editable: isCheckInEditable(config, fromDbDate(row.checkInDate), now),
  }));
}

export async function createCheckIn(
  userId: string,
  habitId: string,
  input: CreateCheckInData,
) {
  await assertHabitOwner(userId, habitId);
  try {
    return await prisma.checkIn.create({
      data: {
        habitId,
        checkInDate: toDbDate(input.checkInDate),
        status: input.status,
        skipReason: input.skipReason ?? null,
        reflectionNote: input.reflectionNote ?? null,
      },
    });
  } catch (err) {
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002") {
      throw new ConflictError("A check-in already exists for this date.");
    }
    throw err;
  }
}

export async function updateCheckIn(
  userId: string,
  checkInId: string,
  input: UpdateCheckInInput,
) {
  const existing = await prisma.checkIn.findUnique({ where: { id: checkInId } });
  if (!existing) throw new NotFoundError("Check-in not found.");
  const config = await loadSchedule(userId, existing.habitId);
  if (!isCheckInEditable(config, fromDbDate(existing.checkInDate), DateTime.utc())) {
    throw new ForbiddenError("The editing window for this check-in has expired.");
  }
  return prisma.checkIn.update({
    where: { id: checkInId },
    data: {
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.skipReason !== undefined ? { skipReason: input.skipReason } : {}),
      ...(input.reflectionNote !== undefined ? { reflectionNote: input.reflectionNote } : {}),
    },
  });
}
