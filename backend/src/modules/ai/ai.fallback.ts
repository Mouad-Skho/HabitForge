import type { StarterActionDraft, WeeklyNudgeDraft } from "../../lib/ai-client.js";

const WHEN: Record<string, string> = {
  MORNING: "ce matin",
  AFTERNOON: "cet après-midi",
  EVENING: "ce soir",
};

export function templateStarterAction(input: {
  title: string;
  goal: string;
  preferredTime: string;
}): StarterActionDraft {
  const when = WHEN[input.preferredTime] ?? "aujourd'hui";
  const title = input.title.trim();
  const goal = input.goal.trim().replace(/\.$/, "");

  return {
    actionText: `2 minutes ${when} : ouvre ce qu'il faut pour « ${title} » et fais la toute première micro-étape vers « ${goal} ».`,
    explanation:
      "Démarrer minuscule (2 minutes) réduit la friction : le but est de créer l'élan, pas de tout accomplir maintenant.",
    nextStep: `Programme un rappel ${when} et valide ton check-in dès que c'est fait.`,
    durationMinutes: 2,
  };
}

export function templateWeeklyNudge(stats: {
  totalHabits: number;
  completedCheckIns: number;
  bestCurrentStreak: number;
}): WeeklyNudgeDraft {
  const highlights = [`${stats.completedCheckIns} check-in(s) validé(s) cette semaine.`];
  if (stats.bestCurrentStreak > 0) {
    highlights.push(`Meilleure série en cours : ${stats.bestCurrentStreak} jour(s).`);
  }
  if (stats.totalHabits === 0) {
    highlights.push("Aucune habitude active pour l'instant.");
  }

  const frictionPoints =
    stats.completedCheckIns === 0
      ? ["Aucune validation cette semaine : reprends par une action de 2 minutes."]
      : [];

  return {
    highlights,
    frictionPoints,
    nextWeekActions: [
      "Choisis une seule habitude prioritaire pour la semaine.",
      "Bloque un créneau de 2 minutes à ton moment préféré.",
    ],
  };
}
