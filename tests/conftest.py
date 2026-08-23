"""
tests/conftest.py — Shared pytest fixtures.
"""
import os
import pytest
from app import create_app
from database import db as _db


@pytest.fixture(scope="session")
def app():
    """Create application configured for testing."""
    os.environ["FLASK_ENV"] = "testing"
    application = create_app("testing")
    yield application


@pytest.fixture(scope="session")
def db(app):
    """Create all tables for the test session."""
    with app.app_context():
        _db.create_all()
        yield _db
        _db.drop_all()


@pytest.fixture(scope="function")
def client(app):
    """Test client with a clean DB per test."""
    with app.app_context():
        _db.create_all()
        with app.test_client() as c:
            yield c
        _db.session.remove()
        _db.drop_all()
