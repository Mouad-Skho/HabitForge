from app import create_app


def test_health_requires_key():
    client = create_app().test_client()
    assert client.get("/health").status_code == 401