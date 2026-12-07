import os

from flask import Flask, jsonify, request


def create_app():
    app = Flask(__name__)

    @app.before_request
    def check_key():
        if request.path == "/":
            return

        expected_key = os.environ.get("AI_SERVICE_KEY")
        provided_key = request.headers.get("X-API-Key")

        if not expected_key or provided_key != expected_key:
            return jsonify(error="unauthorized"), 401

    @app.get("/health")
    def health():
        return jsonify(status="ok")

    return app