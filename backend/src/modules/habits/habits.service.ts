import { DateTime } from "luxon";
import type { Habit } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { HttpError } from "../../lib/http-error.js";
import { serializeStarterAction } from "../ai/ai.serializer.js";
import { serializeHabit, serializeCheckIn, hhmmToDate } from "./habit.serializer.js";
import { computeStreaks } from "./streak.js";
import type { CheckInInput, CreateHabitInput, UpdateHabitInput } from "./habits.schema.js";

async function getOwnedHabit(userId: string, habitId: string): Promise<Habit> {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId, deletedAt: null },
  });
  if (!habit) throw new HttpError(404, "Habitude introuvable");
  return habit;
}

async function ensureDefaultCategory() {
  const existing = await prisma.category.findFirst({ where: { name: "Général" } });
  if (existing) return existing;
  return prisma.category.create({
    data: { name: "Général", description: "Catégorie par défaut" },
  });
}

export async function listHabits(userId: string) {
  const habits = await prisma.habit.findMany({
    where: { userId, deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
  return habits.map(serializeHabit);
}

export async function getHabit(userId: string, habitId: string) {
  const habit = await getOwnedHabit(userId, habitId);
  const checkIns = await prisma.checkIn.findMany({
    where: { habitId },
    orderBy: { checkInDate: "desc" },
    take: 30,
  });
  const starterAction = await prisma.starterAction.findFirst({
    where: { habitId, isCurrent: true },
    orderBy: { createdAt: "desc" },
  });
  return {
    habit: serializeHabit(habit),
    checkIns: checkIns.map(serializeCheckIn),
    starterAction: starterAction ? serializeStarterAction(starterAction) : null,
  };
}

export async function createHabit(userId: string, input: CreateHabitInput) {
  const categoryId = input.categoryId ?? (await ensureDefaultCategory()).id;
  const habit = await prisma.habit.create({
    data: {
      userId,
      categoryId,
      title: input.title,
      goal: input.goal,
      frequency: input.frequency,
      scheduledDays: input.frequency === "DAILY" ? [] : input.scheduledDays,
      scheduledTime: hhmmToDate(input.scheduledTime),
      preferredTime: input.preferredTime,
    },
  });
  return serializeHabit(habit);
}

export async function updateHabit(userId: string, habitId: string, input: UpdateHabitInput) {
  const habit = await getOwnedHabit(userId, habitId);

  let scheduledDays: number[] | undefined;
  if (input.frequency === "DAILY") scheduledDays = [];
  else if (input.scheduledDays !== undefined) scheduledDays = input.scheduledDays;

  const updated = await prisma.habit.update({
    where: { id: habit.id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.goal !== undefined ? { goal: input.goal } : {}),
      ...(input.frequency !== undefined ? { frequency: input.frequency } : {}),
      ...(input.preferredTime !== undefined ? { preferredTime: input.preferredTime } : {}),
      ...(input.scheduledTime !== undefined ? { scheduledTime: hhmmToDate(input.scheduledTime) } : {}),
      ...(scheduledDays !== undefined ? { scheduledDays } : {}),
    },
  });
  return serializeHabit(updated);
}

export async function pauseHabit(userId: string, habitId: string) {
  const habit = await getOwnedHabit(userId, habitId);
  const updated = await prisma.habit.update({
    where: { id: habit.id },
    data: { status: "PAUSED" },
  });
  return serializeHabit(updated);
}

export async function resumeHabit(userId: string, habitId: string) {
  const habit = await getOwnedHabit(userId, habitId);
  const updated = await prisma.habit.update({
    where: { id: habit.id },
    data: { status: "ACTIVE" },
  });
  return serializeHabit(updated);
}

export async function archiveHabit(userId: string, habitId: string) {
  const habit = await getOwnedHabit(userId, habitId);
  const updated = await prisma.habit.update({
    where: { id: habit.id },
    data: { status: "ARCHIVED", archivedAt: new Date() },
  });
  return serializeHabit(updated);
}

export async function checkIn(
  userId: string,
  habitId: string,
  input: CheckInInput,
  timezone: string,
) {
  const habit = await getOwnedHabit(userId, habitId);
  if (habit.status === "ARCHIVED") {
    throw new HttpError(400, "Cette habitude est archivée");
  }

  const zone = DateTime.now().setZone(timezone);
  const dateISO = input.date ?? (zone.isValid ? zone.toISODate() : DateTime.utc().toISODate());
  if (!dateISO) throw new HttpError(400, "Date invalide");
  const checkInDate = new Date(`${dateISO}T00:00:00.000Z`);

  const checkIn = await prisma.checkIn.upsert({
    where: { habitId_checkInDate: { habitId: habit.id, checkInDate } },
    create: {
      habitId: habit.id,
      checkInDate,
      status: input.status,
      reflectionNote: input.reflectionNote ?? null,
      skipReason: input.skipReason ?? null,
    },
    update: {
      status: input.status,
      reflectionNote: input.reflectionNote ?? null,
      skipReason: input.skipReason ?? null,
    },
  });

  const allCheckIns = await prisma.checkIn.findMany({
    where: { habitId: habit.id },
    select: { checkInDate: true, status: true },
  });
  const totalCheckIns = allCheckIns.filter(
    (ci) => ci.status === "STARTER_COMPLETED" || ci.status === "FULL_COMPLETED",
  ).length;
  const { currentStreak, bestStreak } = computeStreaks({
    checkIns: allCheckIns,
    frequency: habit.frequency,
    scheduledDays: habit.scheduledDays,
    today: dateISO,
  });

  const updatedHabit = await prisma.habit.update({
    where: { id: habit.id },
    data: { currentStreak, bestStreak, totalCheckIns },
  });

  return { checkIn: serializeCheckIn(checkIn), habit: serializeHabit(updatedHabit) };
}
