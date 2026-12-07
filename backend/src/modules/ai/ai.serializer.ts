import type { StarterAction, WeeklyNudge } from "@prisma/client";

export function serializeStarterAction(starterAction: StarterAction) {
  return {
    id: starterAction.id,
    habitId: starterAction.habitId,
    actionText: starterAction.actionText,
    explanation: starterAction.explanation,
    nextStep: starterAction.nextStep,
    durationMinutes: starterAction.durationMinutes,
    source: starterAction.source,
    isCurrent: starterAction.isCurrent,
    createdAt: starterAction.createdAt,
  };
}

export function serializeNudge(nudge: WeeklyNudge) {
  return {
    id: nudge.id,
    weekStart: nudge.weekStart.toISOString().slice(0, 10),
    stats: nudge.stats,
    highlights: nudge.highlights,
    frictionPoints: nudge.frictionPoints,
    nextWeekActions: nudge.nextWeekActions,
    source: nudge.source,
    isRead: nudge.isRead,
    isHelpful: nudge.isHelpful,
    createdAt: nudge.createdAt,
  };
}
