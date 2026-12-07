export type GlobalRole = "USER" | "ADMIN";
export type PreferredTime = "MORNING" | "AFTERNOON" | "EVENING";
export type HabitFrequency = "DAILY" | "SELECTED_DAYS";
export type HabitStatus = "ACTIVE" | "PAUSED" | "ARCHIVED";
export type CheckInStatus =
  | "STARTER_COMPLETED"
  | "FULL_COMPLETED"
  | "MISSED"
  | "SKIPPED"
  | "SCHEDULED_OFF";

export interface User {
  id: string;
  name: string;
  email: string;
  globalRole: GlobalRole;
  timezone: string;
  isActive: boolean;
  createdAt: string;
}

export interface Habit {
  id: string;
  title: string;
  goal: string;
  frequency: HabitFrequency;
  scheduledDays: number[];
  scheduledTime: string;
  preferredTime: PreferredTime;
  status: HabitStatus;
  currentStreak: number;
  bestStreak: number;
  totalCheckIns: number;
  categoryId: string;
  createdAt: string;
}

export interface CheckIn {
  id: string;
  habitId: string;
  checkInDate: string;
  status: CheckInStatus;
  skipReason: string | null;
  reflectionNote: string | null;
  recordedAt: string;
}

export interface HabitToday {
  id: string;
  title: string;
  goal: string;
  status: HabitStatus;
  currentStreak: number;
  bestStreak: number;
  preferredTime: PreferredTime;
  todayStatus: CheckInStatus | null;
  canCheckIn: boolean;
}

export interface DashboardSummary {
  totalHabits: number;
  todayCompleted: number;
  todayPending: number;
  bestCurrentStreak: number;
  habits: HabitToday[];
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  timezone: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface HabitInput {
  title: string;
  goal: string;
  frequency: HabitFrequency;
  scheduledDays: number[];
  scheduledTime: string;
  preferredTime: PreferredTime;
}

export interface CheckInInput {
  status: CheckInStatus;
  reflectionNote?: string;
  skipReason?: string;
}

export type StarterActionSource = "AI" | "TEMPLATE" | "USER";

export interface StarterAction {
  id: string;
  habitId: string;
  actionText: string;
  explanation: string | null;
  nextStep: string | null;
  durationMinutes: number;
  source: StarterActionSource;
  isCurrent: boolean;
  createdAt: string;
}

export interface HabitDetail {
  habit: Habit;
  checkIns: CheckIn[];
  starterAction: StarterAction | null;
}

export interface NudgeStats {
  totalHabits?: number;
  completedCheckIns?: number;
  missedCheckIns?: number;
  bestCurrentStreak?: number;
}

export interface WeeklyNudge {
  id: string;
  weekStart: string;
  stats: NudgeStats;
  highlights: string[];
  frictionPoints: string[];
  nextWeekActions: string[];
  source: "AI" | "FALLBACK";
  isRead: boolean;
  isHelpful: boolean | null;
  createdAt: string;
}
