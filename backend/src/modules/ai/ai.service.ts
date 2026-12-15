import { DateTime } from "luxon";
import type { NudgeSource, StarterActionSource } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { HttpError } from "../../lib/http-error.js";
import { requestCoachChat, requestStarterAction, requestWeeklyNudge, type CoachChatMessage } from "../../lib/ai-client.js";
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

export async function chatWithCoach(
  userId: string,
  input: { message: string; history: CoachChatMessage[] },
) {
  const habits = await prisma.habit.findMany({
    where: { userId, deletedAt: null, status: { in: ["ACTIVE", "PAUSED"] } },
    select: { id: true, title: true, goal: true, status: true, currentStreak: true },
    take: 30,
  });
  const checkIns = habits.length
    ? await prisma.checkIn.findMany({
        where: {
          habitId: { in: habits.map((habit) => habit.id) },
          recordedAt: { gte: DateTime.utc().minus({ days: 7 }).toJSDate() },
        },
        select: { status: true },
      })
    : [];
  const context = {
    habits: habits.map(({ title, goal, status, currentStreak }) => ({
      title,
      goal,
      status,
      currentStreak,
    })),
    lastSevenDays: {
      completedCheckIns: checkIns.filter((item) => ["STARTER_COMPLETED", "FULL_COMPLETED"].includes(item.status)).length,
      missedCheckIns: checkIns.filter((item) => item.status === "MISSED").length,
    },
  };
  const result = await requestCoachChat({
    message: input.message,
    history: input.history.slice(-10),
    context,
  });
  if (result) return result;

  const firstHabit = habits[0];
  const language = detectCoachLanguage(input.message);
  const habitName = firstHabit?.title ? ` «${firstHabit.title}»` : "";
  const fallbackReplies = {
    darija: `Salam! N9dro nbda b khotwa sghira${habitName}: jarrab ghir juj d9aye9 lyoum. Chno ashal haja t9der dir daba?`,
    french: `Salut ! Pour commencer${habitName}, choisis une action de deux minutes aujourd'hui. Quelle est la plus petite étape que tu peux faire maintenant ?`,
    english: `I'm here to help. Start${habitName} with one small two-minute action today. What's the easiest first step you can take?`,
  };
  return { reply: fallbackReplies[language], source: "FALLBACK" as const };
}

function detectCoachLanguage(message: string): "darija" | "french" | "english" {
  if (/[\u0600-\u06FF]/.test(message)) return "darija";
  const words = new Set(message.toLowerCase().split(/[^\p{L}]+/u));
  if (["salam", "wach", "bghit", "kifach", "daba", "3lach", "chno"].some((word) => words.has(word))) {
    return "darija";
  }
  if (["salut", "bonjour", "comment", "habitude", "pourquoi", "aide"].some((word) => words.has(word))) {
    return "french";
  }
  return "english";
}
