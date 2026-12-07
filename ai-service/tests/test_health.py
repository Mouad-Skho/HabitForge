
from app import create_app


def test_health_requires_key(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_KEY", "ci-test-key")

    client = create_app().test_client()

    response = client.get("/health")

    assert response.status_code == 401


def test_health_accepts_valid_key(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_KEY", "ci-test-key")

    client = create_app().test_client()

    response = client.get(
        "/health",
        headers={"X-API-Key": "ci-test-key"},
    )

    assert response.status_code == 200
    assert response.json == {"status": "ok"}
def test_health_rejects_request_when_key_is_not_configured(monkeypatch):
    monkeypatch.delenv("AI_SERVICE_KEY", raising=False)
    client = create_app().test_client()

    assert client.get("/health").status_code == 401