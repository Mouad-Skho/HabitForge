import os

from flask import Flask, jsonify, request


def create_app():
    app = Flask(__name__)

    @app.before_request
    def check_key():
        if request.path == "/":
            return
        if request.headers.get("X-API-Key") != os.environ.get("AI_SERVICE_KEY"):
            return jsonify(error="unauthorized"), 401

    @app.get("/health")
    def health():
        return jsonify(status="ok")

    return app