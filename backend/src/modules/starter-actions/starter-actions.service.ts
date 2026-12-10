import { StarterActionSource } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { assertHabitOwner, canViewHabit, NotFoundError } from "../../domain/permissions/access-policy.js";
import type { CreateStarterActionInput } from "./starter-actions.schema.js";

export async function listStarterActions(viewerUserId: string, habitId: string) {
  const visible = await canViewHabit(viewerUserId, habitId);
  if (!visible) throw new NotFoundError("Habit not found.");
  return prisma.starterAction.findMany({ where: { habitId }, orderBy: { createdAt: "desc" } });
}

export async function createStarterAction(
  userId: string,
  habitId: string,
  input: CreateStarterActionInput,
) {
  await assertHabitOwner(userId, habitId);
  return prisma.$transaction(async (tx) => {
    await tx.starterAction.updateMany({ where: { habitId, isCurrent: true }, data: { isCurrent: false } });
    return tx.starterAction.create({
      data: {
        habitId,
        actionText: input.actionText,
        explanation: input.explanation ?? null,
        nextStep: input.nextStep ?? null,
        durationMinutes: input.durationMinutes,
        source: StarterActionSource.USER,
        isCurrent: true,
      },
    });
  });
}
