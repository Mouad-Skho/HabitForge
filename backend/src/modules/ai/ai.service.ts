import { DateTime } from "luxon";
import type { NudgeSource, StarterActionSource } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { HttpError } from "../../lib/http-error.js";
import { requestStarterAction, requestWeeklyNudge } from "../../lib/ai-client.js";
import { templateStarterAction, templateWeeklyNudge } from "./ai.fallback.js";
import { serializeNudge, serializeStarterAction } from "./ai.serializer.js";

function resolveTimezone(timezone: string): string {
  return DateTime.now().setZone(timezone).isValid ? timezone : "utc";
}

export async function generateStarterAction(userId: string, habitId: string) {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId, deletedAt: null },
  });
  if (!habit) throw new HttpError(404, "Habitude introuvable");

  const aiDraft = await requestStarterAction({
    title: habit.title,
    goal: habit.goal,
    preferredTime: habit.preferredTime,
  });
  const draft =
    aiDraft ??
    templateStarterAction({
      title: habit.title,
      goal: habit.goal,
      preferredTime: habit.preferredTime,
    });
  const source: StarterActionSource = aiDraft ? "AI" : "TEMPLATE";

  const [, created] = await prisma.$transaction([
    prisma.starterAction.updateMany({
      where: { habitId: habit.id, isCurrent: true },
      data: { isCurrent: false },
    }),
    prisma.starterAction.create({
      data: {
        habitId: habit.id,
        actionText: draft.actionText,
        explanation: draft.explanation,
        nextStep: draft.nextStep,
        durationMinutes: draft.durationMinutes,
        source,
      },
    }),
  ]);

  return serializeStarterAction(created);
}

export async function getCurrentStarterAction(userId: string, habitId: string) {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId, deletedAt: null },
    select: { id: true },
  });
  if (!habit) throw new HttpError(404, "Habitude introuvable");

  const starterAction = await prisma.starterAction.findFirst({
    where: { habitId: habit.id, isCurrent: true },
    orderBy: { createdAt: "desc" },
  });

  return starterAction ? serializeStarterAction(starterAction) : null;
}

export async function generateWeeklyNudge(userId: string, timezone: string) {
  const now = DateTime.now().setZone(resolveTimezone(timezone));
  const weekStart = now.startOf("week").toISODate();
  if (!weekStart) throw new HttpError(500, "Impossible de calculer la semaine");

  const weekStartDate = new Date(`${weekStart}T00:00:00.000Z`);
  const weekEndDate = new Date(`${now.startOf("week").plus({ days: 7 }).toISODate()}T00:00:00.000Z`);

  const habits = await prisma.habit.findMany({
    where: { userId, deletedAt: null, status: { in: ["ACTIVE", "PAUSED"] } },
    select: { id: true, currentStreak: true },
  });
  const habitIds = habits.map((habit) => habit.id);

  const checkIns = habitIds.length
    ? await prisma.checkIn.findMany({
        where: {
          habitId: { in: habitIds },
          checkInDate: { gte: weekStartDate, lt: weekEndDate },
        },
        select: { status: true },
      })
    : [];

  const stats = {
    totalHabits: habits.length,
    completedCheckIns: checkIns.filter(
      (checkIn) => checkIn.status === "STARTER_COMPLETED" || checkIn.status === "FULL_COMPLETED",
    ).length,
    missedCheckIns: checkIns.filter((checkIn) => checkIn.status === "MISSED").length,
    bestCurrentStreak: habits.reduce((max, habit) => Math.max(max, habit.currentStreak), 0),
  };

  const aiDraft = await requestWeeklyNudge(stats);
  const draft = aiDraft ?? templateWeeklyNudge(stats);
  const source: NudgeSource = aiDraft ? "AI" : "FALLBACK";

  const nudge = await prisma.weeklyNudge.upsert({
    where: { userId_weekStart: { userId, weekStart: weekStartDate } },
    create: {
      userId,
      weekStart: weekStartDate,
      stats,
      highlights: draft.highlights,
      frictionPoints: draft.frictionPoints,
      nextWeekActions: draft.nextWeekActions,
      source,
    },
    update: {
      stats,
      highlights: draft.highlights,
      frictionPoints: draft.frictionPoints,
      nextWeekActions: draft.nextWeekActions,
      source,
    },
  });

  return serializeNudge(nudge);
}

export async function getLatestNudge(userId: string) {
  const nudge = await prisma.weeklyNudge.findFirst({
    where: { userId },
    orderBy: { weekStart: "desc" },
  });

  return nudge ? serializeNudge(nudge) : null;
}
