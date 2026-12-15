import pytest

from app import create_app

KEY = "ci-test-key"


def _headers():
    return {"X-API-Key": KEY}


@pytest.fixture()
def client(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_KEY", KEY)
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    monkeypatch.delenv("LLM_BASE_URL", raising=False)
    monkeypatch.delenv("LLM_MODEL", raising=False)
    return create_app().test_client()


def test_starter_action_returns_two_minute_action(client):
    response = client.post(
        "/starter-action",
        headers=_headers(),
        json={
            "title": "Courir",
            "goal": "Faire du sport chaque jour",
            "preferredTime": "MORNING",
        },
    )

    assert response.status_code == 200
    body = response.get_json()
    assert body["duration_minutes"] == 2
    assert body["starter_action"]
    assert body["explanation"]
    assert body["next_step"]
    assert body["source"] in {"AI", "TEMPLATE"}


def test_starter_action_rejects_missing_fields(client):
    response = client.post("/starter-action", headers=_headers(), json={"title": "x"})

    assert response.status_code == 422
    assert response.get_json()["error"] == "invalid_input"


def test_weekly_nudge_returns_lists(client):
    response = client.post(
        "/weekly-nudge",
        headers=_headers(),
        json={"stats": {"totalHabits": 2, "completedCheckIns": 5, "bestCurrentStreak": 3}},
    )

    assert response.status_code == 200
    body = response.get_json()
    assert isinstance(body["highlights"], list)
    assert isinstance(body["friction_points"], list)
    assert isinstance(body["next_week_actions"], list)
    assert body["source"] in {"AI", "FALLBACK"}


def test_ai_routes_require_key(client):
    response = client.post("/starter-action", json={"title": "x", "goal": "y"})

    assert response.status_code == 401


def test_coach_chat_returns_fallback_reply(client):
    response = client.post(
        "/coach-chat",
        headers=_headers(),
        json={"message": "How can I start reading every day?", "context": {"habits": []}},
    )

    assert response.status_code == 200
    body = response.get_json()
    assert body["reply"]
    assert body["source"] == "FALLBACK"


def test_coach_chat_uses_recent_history_and_habit_context(client, monkeypatch):
    from app import services

    seen = {}

    def fake_chat_json(system, user):
        seen["system"] = system
        seen["user"] = user
        return {"reply": "Try two minutes of reading after breakfast."}

    monkeypatch.setattr(services, "chat_json", fake_chat_json)
    response = client.post(
        "/coach-chat",
        headers=_headers(),
        json={
            "message": "What should I do tomorrow?",
            "history": [{"role": "user", "content": "I want to read more."}],
            "context": {"habits": [{"title": "Read", "currentStreak": 2}]},
        },
    )

    assert response.status_code == 200
    assert response.get_json()["reply"] == "Try two minutes of reading after breakfast."
    assert "I want to read more." in seen["user"]
    assert "Read" in seen["user"]
    assert "Never calculate authoritative streaks" in seen["system"]


def test_coach_chat_rejects_oversized_history(client):
    response = client.post(
        "/coach-chat",
        headers=_headers(),
        json={
            "message": "Hello",
            "history": [{"role": "user", "content": "hi"}] * 11,
        },
    )

    assert response.status_code == 422


def test_coach_chat_requires_api_key(client):
    response = client.post("/coach-chat", json={"message": "Hello"})

    assert response.status_code == 401
