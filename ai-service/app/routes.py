from flask import Blueprint, jsonify, request
from pydantic import ValidationError

from .schemas import CoachChatRequest, StarterActionRequest, WeeklyNudgeRequest
from .services import chat_with_coach, generate_starter_action, generate_weekly_nudge

ai_bp = Blueprint("ai", __name__)


def _payload() -> dict:
    return request.get_json(silent=True) or {}


@ai_bp.post("/starter-action")
def starter_action():
    try:
        payload = StarterActionRequest.model_validate(_payload())
    except ValidationError as exc:
        return jsonify(error="invalid_input", details=exc.errors()), 422

    result = generate_starter_action(payload)
    return jsonify(result.model_dump())


@ai_bp.post("/weekly-nudge")
def weekly_nudge():
    try:
        payload = WeeklyNudgeRequest.model_validate(_payload())
    except ValidationError as exc:
        return jsonify(error="invalid_input", details=exc.errors()), 422

    result = generate_weekly_nudge(payload.stats)
    return jsonify(result.model_dump())


@ai_bp.post("/coach-chat")
def coach_chat():
    try:
        payload = CoachChatRequest.model_validate(_payload())
    except ValidationError as exc:
        return jsonify(error="invalid_input", details=exc.errors()), 422

    result = chat_with_coach(payload)
    return jsonify(result.model_dump())
