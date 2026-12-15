import { z } from "zod";

const starterActionAiSchema = z.object({
  starter_action: z.string().min(1),
  duration_minutes: z.number().int().min(1).max(5),
  explanation: z.string().min(1),
  next_step: z.string().min(1),
  source: z.string().optional(),
});

const weeklyNudgeAiSchema = z.object({
  highlights: z.array(z.string().min(1)).max(10),
  friction_points: z.array(z.string().min(1)).max(10),
  next_week_actions: z.array(z.string().min(1)).max(10),
  source: z.string().optional(),
});

const coachChatAiSchema = z.object({
  reply: z.string().trim().min(1).max(4000),
  source: z.enum(["AI", "FALLBACK"]),
});

export type StarterActionDraft = {
  actionText: string;
  explanation: string;
  nextStep: string;
  durationMinutes: number;
};

export type WeeklyNudgeDraft = {
  highlights: string[];
  frictionPoints: string[];
  nextWeekActions: string[];
};

export type CoachChatMessage = { role: "user" | "assistant"; content: string };

async function postJson<T>(path: string, body: unknown, schema: z.ZodType<T>): Promise<T | null> {
  const baseUrl = process.env.AI_SERVICE_URL;
  if (!baseUrl) return null;

  try {
    const response = await fetch(`${baseUrl.replace(/\/+$/, "")}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": process.env.AI_SERVICE_KEY ?? "",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(16000),
    });

    if (!response.ok) return null;

    const parsed = schema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function requestStarterAction(input: {
  title: string;
  goal: string;
  preferredTime: string;
}): Promise<StarterActionDraft | null> {
  const data = await postJson("/starter-action", input, starterActionAiSchema);
  if (!data) return null;

  return {
    actionText: data.starter_action,
    explanation: data.explanation,
    nextStep: data.next_step,
    durationMinutes: data.duration_minutes,
  };
}

export async function requestWeeklyNudge(
  stats: Record<string, number>,
): Promise<WeeklyNudgeDraft | null> {
  const data = await postJson("/weekly-nudge", { stats }, weeklyNudgeAiSchema);
  if (!data) return null;

  return {
    highlights: data.highlights,
    frictionPoints: data.friction_points,
    nextWeekActions: data.next_week_actions,
  };
}

export async function requestCoachChat(input: {
  message: string;
  history: CoachChatMessage[];
  context: Record<string, unknown>;
}): Promise<{ reply: string; source: "AI" | "FALLBACK" } | null> {
  return postJson("/coach-chat", input, coachChatAiSchema);
}
