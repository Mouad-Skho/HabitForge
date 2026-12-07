import { DateTime } from "luxon";
import type { CheckInStatus } from "@prisma/client";
import { prisma } from "../../config/prisma.js";

const DONE: CheckInStatus[] = ["STARTER_COMPLETED", "FULL_COMPLETED"];

export async function getSummary(userId: string, timezone: string) {
  const todayISO =
    DateTime.now().setZone(timezone).toISODate() ?? new Date().toISOString().slice(0, 10);
  const todayDate = new Date(`${todayISO}T00:00:00.000Z`);
  const todayWeekday = DateTime.fromISO(todayISO).weekday;

  const habits = await prisma.habit.findMany({
    where: { userId, deletedAt: null, status: { in: ["ACTIVE", "PAUSED"] } },
    orderBy: { createdAt: "desc" },
  });

  const habitIds = habits.map((h) => h.id);
  const todayCheckIns = habitIds.length
    ? await prisma.checkIn.findMany({
        where: { habitId: { in: habitIds }, checkInDate: todayDate },
      })
    : [];
  const byHabit = new Map(todayCheckIns.map((ci) => [ci.habitId, ci]));

  let todayCompleted = 0;
  let todayPending = 0;
  let bestCurrentStreak = 0;

  const items = habits.map((habit) => {
    const checkIn = byHabit.get(habit.id) ?? null;
    const todayStatus = checkIn ? checkIn.status : null;
    const scheduledToday =
      habit.frequency === "DAILY" || habit.scheduledDays.includes(todayWeekday);
    const canCheckIn = habit.status === "ACTIVE" && scheduledToday && !checkIn;

    if (todayStatus && DONE.includes(todayStatus)) todayCompleted += 1;
    if (canCheckIn) todayPending += 1;
    if (habit.currentStreak > bestCurrentStreak) bestCurrentStreak = habit.currentStreak;

    return {
      id: habit.id,
      title: habit.title,
      goal: habit.goal,
      status: habit.status,
      currentStreak: habit.currentStreak,
      bestStreak: habit.bestStreak,
      preferredTime: habit.preferredTime,
      todayStatus,
      canCheckIn,
    };
  });

  return {
    totalHabits: habits.length,
    todayCompleted,
    todayPending,
    bestCurrentStreak,
    habits: items,
  };
}
