from typing import Any

from .llm import chat_json
from .schemas import StarterActionRequest, StarterActionResult, WeeklyNudgeResult

_WHEN = {
    "MORNING": "ce matin",
    "AFTERNOON": "cet après-midi",
    "EVENING": "ce soir",
}


def _template_starter(req: StarterActionRequest) -> StarterActionResult:
    when = _WHEN.get((req.preferred_time or "").upper(), "aujourd'hui")
    title = req.title.strip()
    goal = req.goal.strip().rstrip(".")

    return StarterActionResult(
        starter_action=(
            f"2 minutes {when} : ouvre ce qu'il faut pour « {title} » et fais "
            f"la toute première micro-étape vers « {goal} »."
        ),
        duration_minutes=2,
        explanation=(
            "Démarrer minuscule (2 minutes) réduit la friction : l'objectif est "
            "de créer l'élan, pas de tout accomplir maintenant."
        ),
        next_step=(
            f"Programme un rappel {when} et valide ton check-in dès que c'est fait."
        ),
        source="TEMPLATE",
    )


def generate_starter_action(req: StarterActionRequest) -> StarterActionResult:
    data = chat_json(
        system=(
            "Tu es un coach d'habitudes. Réponds STRICTEMENT en JSON avec les clés "
            "starter_action, duration_minutes, explanation, next_step. "
            "L'action doit durer 2 minutes maximum et être concrète."
        ),
        user=(
            f"Titre: {req.title}\nObjectif: {req.goal}\n"
            f"Moment: {req.preferred_time or 'flexible'}"
        ),
    )

    if data:
        data["duration_minutes"] = 2
        data.setdefault("explanation", "")
        data.setdefault("next_step", "")
        try:
            return StarterActionResult(**{**data, "source": "AI"})
        except Exception:
            pass

    return _template_starter(req)


def _template_nudge(stats: dict[str, Any]) -> WeeklyNudgeResult:
    total = int(stats.get("totalHabits", 0) or 0)
    done = int(stats.get("completedCheckIns", 0) or 0)
    best = int(stats.get("bestCurrentStreak", 0) or 0)

    highlights = [f"{done} check-in(s) validé(s) cette semaine."]
    if best > 0:
        highlights.append(f"Meilleure série en cours : {best} jour(s).")
    if total == 0:
        highlights.append("Aucune habitude active pour l'instant.")

    friction_points: list[str] = []
    if done == 0:
        friction_points.append(
            "Aucune validation cette semaine : reprends par une action de 2 minutes."
        )

    next_week_actions = [
        "Choisis une seule habitude prioritaire pour la semaine.",
        "Bloque un créneau de 2 minutes à ton moment préféré.",
    ]

    return WeeklyNudgeResult(
        highlights=highlights,
        friction_points=friction_points,
        next_week_actions=next_week_actions,
        source="FALLBACK",
    )


def generate_weekly_nudge(stats: dict[str, Any]) -> WeeklyNudgeResult:
    data = chat_json(
        system=(
            "Tu es un coach bienveillant. Réponds STRICTEMENT en JSON avec les clés "
            "highlights (liste de strings), friction_points (liste), "
            "next_week_actions (liste). Sois concret et encourageant."
        ),
        user=f"Statistiques de la semaine: {stats}",
    )

    if data:
        try:
            return WeeklyNudgeResult(
                highlights=[str(item) for item in (data.get("highlights") or [])],
                friction_points=[
                    str(item) for item in (data.get("friction_points") or [])
                ],
                next_week_actions=[
                    str(item) for item in (data.get("next_week_actions") or [])
                ],
                source="AI",
            )
        except Exception:
            pass

    return _template_nudge(stats)
