import type {
  AuthResponse,
  CheckIn,
  CheckInInput,
  DashboardSummary,
  Habit,
  HabitDetail,
  HabitInput,
  LoginInput,
  RegisterInput,
  StarterAction,
  User,
  WeeklyNudge,
} from "../types";

const BASE = import.meta.env.VITE_API_URL ?? "/api";
const TOKEN_KEY = "hf_token";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function getErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    const value = (payload as { error?: unknown }).error;
    if (typeof value === "string") return value;
  }
  return fallback;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const contentType = res.headers.get("content-type") ?? "";
  const payload: unknown = contentType.includes("application/json") ? await res.json() : null;

  if (!res.ok) {
    if (res.status === 401 && token) setToken(null);
    throw new ApiError(res.status, getErrorMessage(payload, `Erreur ${res.status}`));
  }

  return payload as T;
}

export const authApi = {
  register: (input: RegisterInput) =>
    request<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify(input) }),
  login: (input: LoginInput) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(input) }),
  me: () => request<{ user: User }>("/auth/me"),
};

export const habitsApi = {
  list: () => request<{ habits: Habit[] }>("/habits"),
  get: (id: string) => request<HabitDetail>(`/habits/${id}`),
  create: (input: HabitInput) =>
    request<{ habit: Habit }>("/habits", { method: "POST", body: JSON.stringify(input) }),
  update: (id: string, input: Partial<HabitInput>) =>
    request<{ habit: Habit }>(`/habits/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  pause: (id: string) => request<{ habit: Habit }>(`/habits/${id}/pause`, { method: "POST" }),
  resume: (id: string) => request<{ habit: Habit }>(`/habits/${id}/resume`, { method: "POST" }),
  archive: (id: string) => request<{ habit: Habit }>(`/habits/${id}`, { method: "DELETE" }),
  checkIn: (id: string, input: CheckInInput) =>
    request<{ checkIn: CheckIn; habit: Habit }>(`/habits/${id}/check-ins`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
};

export const dashboardApi = {
  summary: () => request<DashboardSummary>("/dashboard/summary"),
};

export const aiApi = {
  chat: (input: {
    message: string;
    history: Array<{ role: "user" | "assistant"; content: string }>;
  }) => request<{ reply: string; source: "AI" | "FALLBACK" }>("/ai/chat", { method: "POST", body: JSON.stringify(input) }),
  starterAction: (habitId: string) =>
    request<{ starterAction: StarterAction }>("/ai/starter-action", {
      method: "POST",
      body: JSON.stringify({ habitId }),
    }),
  weeklyNudge: () =>
    request<{ nudge: WeeklyNudge }>("/ai/weekly-nudge", { method: "POST" }),
  latestNudge: () => request<{ nudge: WeeklyNudge | null }>("/ai/weekly-nudge/latest"),
};
