import os

from flask import Flask, jsonify, request

from .routes import ai_bp


def create_app():
    app = Flask(__name__)
    app.register_blueprint(ai_bp)

    @app.before_request
    def check_key():
        if request.path == "/" or request.method == "OPTIONS":
            return None

        expected_key = os.environ.get("AI_SERVICE_KEY")
        provided_key = request.headers.get("X-API-Key")

        if not expected_key or provided_key != expected_key:
            return jsonify(error="unauthorized"), 401
        return None

    @app.get("/health")
    def health():
        return jsonify(status="ok")

    return app
