"""
database/__init__.py — SQLAlchemy instance shared across the app.
Import `db` from here everywhere you need database access.
"""
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()
