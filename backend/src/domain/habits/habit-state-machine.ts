import { HabitStatus } from "@prisma/client";

export type HabitTransition = "pause" | "resume" | "archive" | "restore";

type TransitionRule = { from: readonly HabitStatus[]; to: HabitStatus };

const TRANSITIONS: Record<HabitTransition, TransitionRule> = {
  pause: { from: [HabitStatus.ACTIVE], to: HabitStatus.PAUSED },
  resume: { from: [HabitStatus.PAUSED], to: HabitStatus.ACTIVE },
  archive: { from: [HabitStatus.ACTIVE, HabitStatus.PAUSED], to: HabitStatus.ARCHIVED },
  restore: { from: [HabitStatus.ARCHIVED], to: HabitStatus.ACTIVE },
};

export class InvalidTransitionError extends Error {
  status = 409;
  code = "INVALID_TRANSITION";
  constructor(current: HabitStatus, transition: HabitTransition) {
    super(`Cannot ${transition} a habit in status ${current}.`);
    this.name = "InvalidTransitionError";
  }
}

export function canTransition(current: HabitStatus, transition: HabitTransition): boolean {
  return TRANSITIONS[transition].from.includes(current);
}

export function resolveTransition(current: HabitStatus, transition: HabitTransition): HabitStatus {
  const rule = TRANSITIONS[transition];
  if (!rule.from.includes(current)) throw new InvalidTransitionError(current, transition);
  return rule.to;
}
