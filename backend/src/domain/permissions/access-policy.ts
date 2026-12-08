import { AssignmentStatus, MemberStatus, WorkspaceRole } from "@prisma/client";
import { prisma } from "../../config/prisma.js";

export class ForbiddenError extends Error {
  status = 403;
  code = "FORBIDDEN";
  constructor(message = "You are not allowed to access this resource.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends Error {
  status = 404;
  code = "NOT_FOUND";
  constructor(message = "Resource not found.") {
    super(message);
    this.name = "NotFoundError";
  }
}

export async function assertHabitOwner(
  userId: string,
  habitId: string,
): Promise<{ id: string; userId: string }> {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, deletedAt: null },
    select: { id: true, userId: true },
  });
  if (!habit) throw new NotFoundError("Habit not found.");
  if (habit.userId !== userId) throw new ForbiddenError("You do not own this habit.");
  return habit;
}

export async function assertActiveCoachOfMember(
  coachUserId: string,
  memberUserId: string,
): Promise<{ id: string }> {
  const assignment = await prisma.coachAssignment.findFirst({
    where: {
      status: AssignmentStatus.ACTIVE,
      member: { userId: memberUserId },
      coach: { userId: coachUserId, status: MemberStatus.ACTIVE },
    },
    select: { id: true },
  });
  if (!assignment) throw new ForbiddenError("You are not the active coach of this member.");
  return assignment;
}

export async function assertWorkspaceMember(
  userId: string,
  workspaceId: string,
): Promise<{ id: string; workspaceRole: WorkspaceRole }> {
  const membership = await prisma.workspaceMember.findFirst({
    where: { workspaceId, userId, status: MemberStatus.ACTIVE },
    select: { id: true, workspaceRole: true },
  });
  if (!membership) throw new ForbiddenError("You are not an active member of this workspace.");
  return membership;
}

export async function canViewHabit(
  viewerUserId: string,
  habitId: string,
): Promise<boolean> {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, deletedAt: null },
    select: { userId: true },
  });
  if (!habit) return false;
  if (habit.userId === viewerUserId) return true;

  const share = await prisma.habitShare.findFirst({
    where: { habitId, revokedAt: null, userId: habit.userId },
    select: { id: true },
  });
  if (!share) return false;

  const assignment = await prisma.coachAssignment.findFirst({
    where: {
      status: AssignmentStatus.ACTIVE,
      member: { userId: habit.userId },
      coach: { userId: viewerUserId },
    },
    select: { id: true },
  });
  return Boolean(assignment);
}
