"""
app.py — Flask application factory.

Usage:
    python app.py            # run development server
    flask run                # alternative via Flask CLI
"""
import os
from flask import Flask
from database import db
from config import config_map


def create_app(config_name: str = None) -> Flask:
    """Create and configure the Flask application."""
    app = Flask(__name__)

    # ── Load config ────────────────────────────────────────────────────────────
    env = config_name or os.environ.get("FLASK_ENV", "development")
    app.config.from_object(config_map.get(env, config_map["default"]))

    # ── Ensure upload folder exists ────────────────────────────────────────────
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    # ── Database ───────────────────────────────────────────────────────────────
    db.init_app(app)

    with app.app_context():
        # Import models so SQLAlchemy registers them before create_all
        from models import candidate, job_description  # noqa: F401
        db.create_all()

    # ── Blueprints ─────────────────────────────────────────────────────────────
    from routes.main import main_bp
    from routes.upload import upload_bp
    from routes.api import api_bp

    app.register_blueprint(main_bp)
    app.register_blueprint(upload_bp)
    app.register_blueprint(api_bp, url_prefix="/api")

    return app


# ── Entry point ────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    application = create_app()
    application.run(host="0.0.0.0", port=5000, debug=True)
