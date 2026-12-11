/**
 * HabitForge seed  ->  prisma/seed.ts
 *
 * DEV ONLY: it TRUNCATES every table first. Run it against a Neon dev branch,
 * never against production data. (audit_logs has a no-DELETE trigger, which is
 * why we TRUNCATE instead of deleteMany.)
 *
 * All seeded accounts use the password:  Password123!
 */
import {
  PrismaClient,
  CheckInStatus,
  GlobalRole,
  WorkspaceRole,
  MemberStatus,
  AssignmentInitiator,
  AssignmentStatus,
  HabitFrequency,
  PreferredTime,
  HabitStatus,
  StarterActionSource,
  CompletionType,
  RequestStatus,
  NotificationType,
  NudgeSource,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// ------------------------------------------------------------------ helpers
const DAY = 86_400_000;
const today = new Date();
today.setUTCHours(0, 0, 0, 0);

/** Calendar date (UTC midnight) N days ago -> for DATE columns */
const daysAgo = (n: number) => new Date(today.getTime() - n * DAY);
/** Instant N days ago (+ optional hours) -> for TIMESTAMPTZ columns */
const instantAgo = (days: number, hours = 0) =>
  new Date(Date.now() - days * DAY - hours * 3_600_000);
/** ISO weekday 1=Mon..7=Sun */
const isoDow = (d: Date) => d.getUTCDay() || 7;
/** Wall-clock time for TIME columns */
const at = (h: number, m = 0) => new Date(Date.UTC(1970, 0, 1, h, m));

const DONE: CheckInStatus[] = [CheckInStatus.STARTER_COMPLETED, CheckInStatus.FULL_COMPLETED];

type Row = { date: Date; status: CheckInStatus; skipReason?: string; reflectionNote?: string };

/** One row per evaluated scheduled day, from `from` days ago to yesterday. */
function planCheckIns(opts: {
  from: number;
  to?: number; // days ago, inclusive (default 1 = yesterday)
  scheduledDays?: number[]; // undefined = DAILY
  overrides?: Record<number, Partial<Row> & { status: CheckInStatus }>;
}): Row[] {
  const rows: Row[] = [];
  for (let off = opts.from; off >= (opts.to ?? 1); off--) {
    const date = daysAgo(off);
    if (opts.scheduledDays && !opts.scheduledDays.includes(isoDow(date))) continue;
    const base: Row = {
      date,
      status: off % 2 === 0 ? CheckInStatus.FULL_COMPLETED : CheckInStatus.STARTER_COMPLETED,
    };
    rows.push({ ...base, ...(opts.overrides?.[off] ?? {}) });
  }
  return rows;
}

/** Streak numbers derived from the rows (the app treats these as a cache). */
function streaks(rows: Row[]) {
  let run = 0, best = 0, total = 0;
  for (const r of rows) {
    if (DONE.includes(r.status)) {
      run++; total++; best = Math.max(best, run);
    } else {
      run = 0;
    }
  }
  return { currentStreak: run, bestStreak: best, totalCheckIns: total };
}

// --------------------------------------------------------------------- main
async function main() {
  const host = new URL(process.env.DATABASE_URL ?? "").hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  if (!isLocal && process.env.ALLOW_REMOTE_SEED !== "true") {
    throw new Error(`Refusing to seed non-local database (${host}). Set ALLOW_REMOTE_SEED=true to override.`);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed with NODE_ENV=production");
  }

  console.log("Resetting tables…");
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE audit_logs, notifications, weekly_nudges, coach_change_requests,
      late_check_in_requests, habit_shares, check_ins, starter_actions, habit_pauses,
      habits, categories, coach_assignments, workspace_members, workspaces, users
    RESTART IDENTITY CASCADE
  `);

  const passwordHash = await bcrypt.hash("Password123!", 10);

  // ------------------------------------------------------------- categories
  const [health, learning, mindfulness, productivity] = await Promise.all([
    prisma.category.create({ data: { name: "Health & Fitness", description: "Movement, sleep and nutrition" } }),
    prisma.category.create({ data: { name: "Learning", description: "Reading, languages, courses" } }),
    prisma.category.create({ data: { name: "Mindfulness", description: "Meditation, journaling, gratitude" } }),
    prisma.category.create({ data: { name: "Productivity", description: "Focus, planning, routines" } }),
  ]);

  // ------------------------------------------------------------------ users
  const mk = (name: string, email: string, role: GlobalRole = GlobalRole.USER, timezone = "Africa/Casablanca") =>
    prisma.user.create({ data: { name, email, passwordHash, globalRole: role, timezone } });

  const admin = await mk("Amina Admin", "admin@habitforge.test", GlobalRole.ADMIN);
  const sara = await mk("Sara Coach", "sara@habitforge.test");
  const omar = await mk("Omar Coach", "omar@habitforge.test");
  const yassine = await mk("Yassine Member", "yassine@habitforge.test");
  const lina = await mk("Lina Member", "lina@habitforge.test", GlobalRole.USER, "Europe/Paris");
  const mehdi = await mk("Mehdi Member", "mehdi@habitforge.test");

  // Anonymized account (satisfies users_identity_chk: no PII, inactive)
  const ghost = await prisma.user.create({
    data: {
      name: "Deleted user",
      email: null,
      passwordHash: null,
      isActive: false,
      deletionRequestedAt: instantAgo(40),
      anonymizedAt: instantAgo(35),
    },
  });

  // ------------------------------------------------------------- workspace
  const ws = await prisma.workspace.create({
    data: {
      name: "Morning Builders",
      description: "Shared workspace for building morning routines",
      createdById: admin.id,
    },
  });

  const member = (userId: string, role: WorkspaceRole, joinedDays: number) =>
    prisma.workspaceMember.create({
      data: { workspaceId: ws.id, userId, workspaceRole: role, joinedAt: instantAgo(joinedDays) },
    });

  const saraM = await member(sara.id, WorkspaceRole.COACH, 60);
  const omarM = await member(omar.id, WorkspaceRole.COACH, 60);
  const yassineM = await member(yassine.id, WorkspaceRole.MEMBER, 45);
  const linaM = await member(lina.id, WorkspaceRole.MEMBER, 45);
  const mehdiM = await member(mehdi.id, WorkspaceRole.MEMBER, 20);

  // LEFT membership: needs left_at (wm_left_at_chk)
  await prisma.workspaceMember.create({
    data: {
      workspaceId: ws.id,
      userId: ghost.id,
      status: MemberStatus.LEFT,
      joinedAt: instantAgo(50),
      leftAt: instantAgo(38),
    },
  });

  // ------------------------------------------------------ coach assignments
  const assign = (
    coachMemberId: string,
    memberId: string,
    initiatedBy: AssignmentInitiator,
    status: AssignmentStatus,
    startedDaysAgo?: number,
    endedDaysAgo?: number,
  ) =>
    prisma.coachAssignment.create({
      data: {
        workspaceId: ws.id,
        coachMemberId,
        memberId,
        initiatedBy,
        status,
        startedAt: startedDaysAgo !== undefined ? instantAgo(startedDaysAgo) : null,
        endedAt: endedDaysAgo !== undefined ? instantAgo(endedDaysAgo) : null,
      },
    });

  const saraYassine = await assign(saraM.id, yassineM.id, AssignmentInitiator.ADMIN, AssignmentStatus.ACTIVE, 40);
  const omarLinaOld = await assign(omarM.id, linaM.id, AssignmentInitiator.ADMIN, AssignmentStatus.ENDED, 40, 15);
  const saraLina = await assign(saraM.id, linaM.id, AssignmentInitiator.ADMIN, AssignmentStatus.ACTIVE, 15);
  await assign(omarM.id, mehdiM.id, AssignmentInitiator.COACH, AssignmentStatus.PENDING); // invitation

  // ------------------------------------------------ coach change requests
  // Lina: approved (old = Omar, new = Sara)
  await prisma.coachChangeRequest.create({
    data: {
      workspaceId: ws.id,
      memberId: linaM.id,
      currentAssignmentId: omarLinaOld.id,
      preferredCoachMemberId: saraM.id,
      reason: "Schedules did not match, I need an evening coach.",
      status: RequestStatus.APPROVED,
      decidedById: admin.id,
      decisionNote: "Reassigned to Sara.",
      newAssignmentId: saraLina.id,
      resolvedAt: instantAgo(15),
      createdAt: instantAgo(17),
    },
  });
  // Yassine: still pending (current assignment unchanged)
  await prisma.coachChangeRequest.create({
    data: {
      workspaceId: ws.id,
      memberId: yassineM.id,
      currentAssignmentId: saraYassine.id,
      preferredCoachMemberId: omarM.id,
      reason: "I would like a coach with running experience.",
      status: RequestStatus.PENDING,
    },
  });

  // ================================================================ HABITS
  // ---- Yassine: Morning run (DAILY) ----
  const runRows = planCheckIns({
    from: 14,
    overrides: {
      9: { status: CheckInStatus.FULL_COMPLETED, reflectionNote: "Late check-in approved by coach" },
      6: { status: CheckInStatus.SKIPPED, skipReason: "Travelling" },
      3: { status: CheckInStatus.MISSED, skipReason: "Phone died, forgot to log" }, // pending late request
    },
  });
  const run = await prisma.habit.create({
    data: {
      userId: yassine.id,
      categoryId: health.id,
      title: "Morning run",
      goal: "Run 3 km before work",
      frequency: HabitFrequency.DAILY,
      scheduledDays: [],
      scheduledTime: at(7, 0),
      preferredTime: PreferredTime.MORNING,
      createdAt: instantAgo(30),
      ...streaks(runRows),
    },
  });
  await prisma.checkIn.createMany({
    data: runRows.map((r) => ({
      habitId: run.id,
      checkInDate: r.date,
      status: r.status,
      ...(r.skipReason !== undefined ? { skipReason: r.skipReason } : {}),
      ...(r.reflectionNote !== undefined ? { reflectionNote: r.reflectionNote } : {}),
    })),
  });
  // Starter actions: one old (not current) + one current
  await prisma.starterAction.createMany({
    data: [
      {
        habitId: run.id, actionText: "Run for 5 minutes", durationMinutes: 5,
        source: StarterActionSource.USER, isCurrent: false, createdAt: instantAgo(30),
      },
      {
        habitId: run.id, actionText: "Put on running shoes and step outside", durationMinutes: 2,
        explanation: "Starting is the hardest part; shoes on removes the friction.",
        nextStep: "Walk to the end of the street.", source: StarterActionSource.AI, isCurrent: true,
        createdAt: instantAgo(20),
      },
    ],
  });

  // ---- Yassine: Read (SELECTED_DAYS Mon/Wed/Fri) ----
  const readDays = [1, 3, 5];
  const readRows = planCheckIns({ from: 14, scheduledDays: readDays });
  const read = await prisma.habit.create({
    data: {
      userId: yassine.id,
      categoryId: learning.id,
      title: "Read 10 pages",
      goal: "Finish one book a month",
      frequency: HabitFrequency.SELECTED_DAYS,
      scheduledDays: readDays,
      scheduledTime: at(21, 30),
      preferredTime: PreferredTime.EVENING,
      createdAt: instantAgo(25),
      ...streaks(readRows),
    },
  });
  await prisma.checkIn.createMany({
    data: readRows.map((r) => ({ habitId: read.id, checkInDate: r.date, status: r.status })),
  });
  await prisma.starterAction.create({
    data: {
      habitId: read.id, actionText: "Open the book and read one paragraph", durationMinutes: 2,
      source: StarterActionSource.TEMPLATE,
    },
  });

  // ---- Lina: Meditate (PAUSED, with open pause + one closed pause) ----
  const medRows = planCheckIns({ from: 14, to: 8 });
  const meditate = await prisma.habit.create({
    data: {
      userId: lina.id,
      categoryId: mindfulness.id,
      title: "Meditate",
      goal: "Calm start to the day",
      frequency: HabitFrequency.DAILY,
      scheduledDays: [],
      scheduledTime: at(8, 0),
      preferredTime: PreferredTime.MORNING,
      status: HabitStatus.PAUSED,
      createdAt: instantAgo(50),
      ...streaks(medRows),
    },
  });
  await prisma.checkIn.createMany({
    data: medRows.map((r) => ({ habitId: meditate.id, checkInDate: r.date, status: r.status })),
  });
  await prisma.habitPause.createMany({
    data: [
      { habitId: meditate.id, pausedAt: instantAgo(30), resumedAt: instantAgo(20) }, // closed
      { habitId: meditate.id, pausedAt: instantAgo(7), resumedAt: null }, // open (unique)
    ],
  });
  await prisma.starterAction.create({
    data: {
      habitId: meditate.id, actionText: "Sit down and take 3 deep breaths", durationMinutes: 1,
      source: StarterActionSource.AI,
    },
  });

  // ---- Lina: Journal (ARCHIVED -> archived_at required) ----
  const journal = await prisma.habit.create({
    data: {
      userId: lina.id,
      categoryId: mindfulness.id,
      title: "Evening journal",
      goal: "Write three lines about my day",
      frequency: HabitFrequency.DAILY,
      scheduledDays: [],
      scheduledTime: at(22, 0),
      preferredTime: PreferredTime.EVENING,
      status: HabitStatus.ARCHIVED,
      archivedAt: instantAgo(10),
      currentStreak: 0,
      bestStreak: 6,
      totalCheckIns: 14,
      createdAt: instantAgo(60),
    },
  });
  await prisma.starterAction.create({
    data: { habitId: journal.id, actionText: "Write one sentence", source: StarterActionSource.USER },
  });

  // ---- Mehdi: Drink water (DAILY) ----
  const waterRows = planCheckIns({ from: 7 });
  const water = await prisma.habit.create({
    data: {
      userId: mehdi.id,
      categoryId: productivity.id,
      title: "Drink a glass of water",
      goal: "Hydrate before coffee",
      frequency: HabitFrequency.DAILY,
      scheduledDays: [],
      scheduledTime: at(6, 45),
      preferredTime: PreferredTime.MORNING,
      createdAt: instantAgo(8),
      ...streaks(waterRows),
    },
  });
  await prisma.checkIn.createMany({
    data: waterRows.map((r) => ({ habitId: water.id, checkInDate: r.date, status: r.status })),
  });
  await prisma.starterAction.create({
    data: { habitId: water.id, actionText: "Fill a glass", source: StarterActionSource.TEMPLATE },
  });

  // ------------------------------------------------------------ habit shares
  // hs_habit_owner_fk + hs_membership_fk: owner & workspace member must match
  await prisma.habitShare.createMany({
    data: [
      { habitId: run.id, workspaceId: ws.id, userId: yassine.id, sharedAt: instantAgo(28) }, // active
      { habitId: read.id, workspaceId: ws.id, userId: yassine.id, sharedAt: instantAgo(20), revokedAt: instantAgo(12) }, // revoked
      { habitId: meditate.id, workspaceId: ws.id, userId: lina.id, sharedAt: instantAgo(14) }, // active
    ],
  });

  // --------------------------------------------------- late check-in requests
  // Pending: date has a MISSED row, assignment is ACTIVE
  const lcrPending = await prisma.lateCheckInRequest.create({
    data: {
      habitId: run.id,
      userId: yassine.id,
      coachAssignmentId: saraYassine.id,
      requestedDate: daysAgo(3),
      requestedStatus: CompletionType.STARTER_COMPLETED,
      reason: "I did the starter action but my phone died before I could log it.",
      status: RequestStatus.PENDING,
    },
  });
  // Approved: the matching check-in above (9 days ago) is already FULL_COMPLETED
  const lcrApproved = await prisma.lateCheckInRequest.create({
    data: {
      habitId: run.id,
      userId: yassine.id,
      coachAssignmentId: saraYassine.id,
      requestedDate: daysAgo(9),
      requestedStatus: CompletionType.FULL_COMPLETED,
      reason: "Forgot to log after my run.",
      status: RequestStatus.APPROVED,
      decidedById: sara.id,
      decidedAt: instantAgo(8),
      decisionNote: "Strava screenshot confirms it.",
      createdAt: instantAgo(8, 3),
    },
  });

  // ----------------------------------------------------------- weekly nudge
  const thisMonday = new Date(today);
  thisMonday.setUTCDate(thisMonday.getUTCDate() - ((thisMonday.getUTCDay() + 6) % 7));
  const lastMonday = new Date(thisMonday.getTime() - 7 * DAY); // ISO Monday (wn_week_start_chk)

  await prisma.weeklyNudge.create({
    data: {
      userId: yassine.id,
      weekStart: lastMonday,
      stats: { completionRate: 0.71, completed: 5, eligible: 7, streakChange: -2, topSkipReason: "Travelling" },
      highlights: ["You completed 5 of 7 runs", "Best day: Saturday"],
      frictionPoints: ["Travel days break the routine", "Logging after the fact"],
      nextWeekActions: ["Pack running shoes when travelling", "Log right after the run"],
      source: NudgeSource.AI,
    },
  });

  // ------------------------------------------------------------ notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: sara.id, type: NotificationType.LATE_CHECK_IN_REQUEST,
        title: "New late check-in request",
        message: "Yassine submitted a late check-in request for Morning run.",
        relatedEntityType: "late_check_in_request", relatedEntityId: lcrPending.id,
      },
      {
        userId: yassine.id, type: NotificationType.WEEKLY_NUDGE_READY,
        title: "Your weekly nudge is ready", message: "See how last week went.",
      },
      {
        userId: yassine.id, type: NotificationType.STREAK_MILESTONE,
        title: "Streak milestone", message: "You reached a 2-day streak on Morning run.", isRead: true,
      },
      {
        userId: yassine.id, type: NotificationType.LATE_CHECK_IN_REQUEST,
        title: "Late check-in approved", message: "Sara approved your request for Morning run.",
        relatedEntityType: "late_check_in_request", relatedEntityId: lcrApproved.id, isRead: true,
      },
      {
        userId: mehdi.id, type: NotificationType.COACH_ASSIGNMENT,
        title: "Coach invitation", message: "Omar invited you to be your coach.",
      },
      {
        userId: lina.id, type: NotificationType.DAILY_REMINDER,
        title: "Daily reminder", message: "Time for your starter action.",
      },
    ],
  });

  // -------------------------------------------------------------- audit logs
  await prisma.auditLog.createMany({
    data: [
      { actorId: admin.id, action: "WORKSPACE_CREATED", entityType: "workspace", entityId: ws.id, details: {} },
      { actorId: admin.id, action: "COACH_ASSIGNED", entityType: "coach_assignment", entityId: saraYassine.id, details: { initiatedBy: "ADMIN" } },
      { actorId: sara.id, action: "LATE_REQUEST_APPROVED", entityType: "late_check_in_request", entityId: lcrApproved.id, details: { habitId: run.id, requestedStatus: "FULL_COMPLETED" } },
      { actorId: admin.id, action: "COACH_CHANGE_APPROVED", entityType: "coach_assignment", entityId: saraLina.id, details: { endedAssignmentId: omarLinaOld.id } },
      { actorId: null, action: "LATE_REQUEST_AUTO_CANCELLED", entityType: "workspace_member", entityId: null, details: { reason: "WORKSPACE_DEPARTURE" } }, // system action
      { actorId: ghost.id, action: "ACCOUNT_ANONYMIZED", entityType: "user", entityId: ghost.id, details: {} },
    ],
  });

  console.log("Seed complete ✔  (login: <email> / Password123!)");
  console.log("  admin@habitforge.test | sara@ / omar@ (coaches) | yassine@ / lina@ / mehdi@ (members)  @habitforge.test");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());