import { HabitFrequency, HabitStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { assertHabitOwner, canViewHabit, NotFoundError } from "../../domain/permissions/access-policy.js";
import { resolveTransition, type HabitTransition } from "../../domain/habits/habit-state-machine.js";
import type { CreateHabitInput, UpdateHabitInput } from "./habit.schema.js";

function toTimeDate(hhmm: string): Date {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return new Date(Date.UTC(1970, 0, 1, h, m, 0));
}

async function assertCategoryExists(categoryId: string): Promise<void> {
  const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!category) throw new NotFoundError("Category not found.");
}

export async function createHabit(userId: string, input: CreateHabitInput) {
  await assertCategoryExists(input.categoryId);
  return prisma.habit.create({
    data: {
      userId,
      categoryId: input.categoryId,
      title: input.title,
      goal: input.goal,
      frequency: input.frequency,
      scheduledDays: input.frequency === HabitFrequency.DAILY ? [] : input.scheduledDays,
      scheduledTime: toTimeDate(input.scheduledTime),
      preferredTime: input.preferredTime,
    },
  });
}

export async function listHabits(
  userId: string,
  filters: { status?: HabitStatus | undefined; categoryId?: string | undefined },
) {
  const where: Prisma.HabitWhereInput = { userId, deletedAt: null };
  if (filters.status !== undefined) where.status = filters.status;
  if (filters.categoryId !== undefined) where.categoryId = filters.categoryId;
  return prisma.habit.findMany({ where, orderBy: { createdAt: "desc" } });
}

export async function getHabit(viewerUserId: string, habitId: string) {
  const visible = await canViewHabit(viewerUserId, habitId);
  if (!visible) throw new NotFoundError("Habit not found.");
  return prisma.habit.findFirst({ where: { id: habitId, deletedAt: null } });
}

export async function updateHabit(userId: string, habitId: string, input: UpdateHabitInput) {
  await assertHabitOwner(userId, habitId);
  const data: Prisma.HabitUncheckedUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.goal !== undefined) data.goal = input.goal;
  if (input.preferredTime !== undefined) data.preferredTime = input.preferredTime;
  if (input.scheduledTime !== undefined) data.scheduledTime = toTimeDate(input.scheduledTime);
  if (input.frequency !== undefined) data.frequency = input.frequency;
  if (input.scheduledDays !== undefined) data.scheduledDays = input.scheduledDays;
  if (input.categoryId !== undefined) {
    await assertCategoryExists(input.categoryId);
    data.categoryId = input.categoryId;
  }
  return prisma.habit.update({ where: { id: habitId }, data });
}

export async function softDeleteHabit(userId: string, habitId: string): Promise<void> {
  await assertHabitOwner(userId, habitId);
  const now = new Date();
  await prisma.habit.update({
    where: { id: habitId },
    data: { deletedAt: now, status: HabitStatus.ARCHIVED, archivedAt: now },
  });
}

export async function transitionHabit(userId: string, habitId: string, transition: HabitTransition) {
  await assertHabitOwner(userId, habitId);
  const habit = await prisma.habit.findUniqueOrThrow({ where: { id: habitId }, select: { status: true } });
  const target = resolveTransition(habit.status, transition);

  return prisma.$transaction(async (tx) => {
    if (transition === "pause") {
      await tx.habitPause.create({ data: { habitId } });
    } else {
      const open = await tx.habitPause.findFirst({
        where: { habitId, resumedAt: null },
        orderBy: { pausedAt: "desc" },
        select: { id: true },
      });
      if (open) await tx.habitPause.update({ where: { id: open.id }, data: { resumedAt: new Date() } });
    }

    const data: Prisma.HabitUncheckedUpdateInput = { status: target };
    if (transition === "archive") data.archivedAt = new Date();
    if (transition === "restore") data.archivedAt = null;
    return tx.habit.update({ where: { id: habitId }, data });
  });
}
