import sqlite3

import pytest
from fastapi.testclient import TestClient

from app.routes import auth
from app.main import app
from app.services import accounts


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("CINEMATCH_DB_PATH", str(tmp_path / "accounts.sqlite3"))
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setattr(accounts, "PBKDF2_ITERATIONS", 1_000)
    monkeypatch.setattr(accounts, "_DUMMY_PASSWORD_HASH", None)
    with TestClient(app) as test_client:
        yield test_client


def register(client, email="filmfan@example.com", name="Film Fan"):
    return client.post("/auth/register", json={
        "email": email,
        "name": name,
        "password": "a-secure-test-password",
    })


def test_postgres_connection_adapter_converts_placeholders():
    class FakeConnection:
        query = None
        parameters = None

        def execute(self, query, parameters):
            self.query = query
            self.parameters = parameters

    raw_connection = FakeConnection()
    connection = accounts._ConnectionAdapter(raw_connection, is_postgres=True)

    connection.execute(
        "SELECT id FROM users WHERE email = ? AND id = ?",
        ("filmfan@example.com", "user-1"),
    )

    assert raw_connection.query == "SELECT id FROM users WHERE email = %s AND id = %s"
    assert raw_connection.parameters == ("filmfan@example.com", "user-1")


def test_connection_uses_postgres_url_when_configured(monkeypatch):
    class FakeConnection:
        committed = False
        closed = False

        def execute(self, query, parameters=()):
            return query, parameters

        def commit(self):
            self.committed = True

        def rollback(self):
            pass

        def close(self):
            self.closed = True

    raw_connection = FakeConnection()
    connect_args = {}

    def fake_connect(database_url, **kwargs):
        connect_args["database_url"] = database_url
        connect_args.update(kwargs)
        return raw_connection

    monkeypatch.setenv("DATABASE_URL", "postgres://db.example/cinematch")
    monkeypatch.setattr(accounts.psycopg, "connect", fake_connect)
    monkeypatch.setattr(accounts, "_initialize_postgres_schema", lambda connection: None)

    with accounts._connection() as connection:
        connection.execute("SELECT id FROM users WHERE email = ?", ("filmfan@example.com",))

    assert connect_args["database_url"] == "postgresql://db.example/cinematch"
    assert connect_args["row_factory"] is accounts.dict_row
    assert raw_connection.committed is True
    assert raw_connection.closed is True


def test_postgres_schema_uses_double_precision_for_session_expiry(monkeypatch):
    class FakeConnection:
        def __init__(self):
            self.statements = []
            self.committed = False

        def execute(self, statement):
            self.statements.append(statement)

        def commit(self):
            self.committed = True

    monkeypatch.setattr(accounts, "_POSTGRES_SCHEMA_INITIALIZED", False)
    connection = FakeConnection()

    accounts._initialize_postgres_schema(connection)

    assert connection.statements[0] == "SELECT pg_advisory_xact_lock(527018104693)"
    assert any("expires_at DOUBLE PRECISION" in statement for statement in connection.statements)
    assert connection.committed is True


def test_none_samesite_emits_secure_cookie(monkeypatch):
    from fastapi import Response

    monkeypatch.setenv("CINEMATCH_COOKIE_SAMESITE", "none")
    monkeypatch.setenv("CINEMATCH_COOKIE_SECURE", "true")
    response = Response()

    auth._set_session_cookie(response, "test-token")

    cookie = response.headers["set-cookie"].lower()
    assert "samesite=none" in cookie
    assert "secure" in cookie


def test_none_samesite_requires_secure_cookie(monkeypatch):
    monkeypatch.setenv("CINEMATCH_COOKIE_SAMESITE", "none")
    monkeypatch.setenv("CINEMATCH_COOKIE_SECURE", "false")

    with pytest.raises(ValueError, match="must be true"):
        auth._session_cookie_settings()


def test_registration_creates_secure_session_cookie(client):
    response = register(client)

    assert response.status_code == 201
    assert response.json()["user"]["email"] == "filmfan@example.com"
    assert "password" not in response.json()["user"]
    assert response.headers["set-cookie"].lower().find("httponly") >= 0
    assert client.get("/auth/me").json()["user"]["id"] == response.json()["user"]["id"]


def test_accounts_keep_movie_data_separate(client):
    first = register(client)
    first_id = first.json()["user"]["id"]
    saved_data = {
        "account_id": first_id,
        "watchlist": [{"id": 550, "title": "Fight Club"}],
        "history": [],
        "answers": {},
        "feedback": {},
    }
    assert client.put("/auth/data", json=saved_data).status_code == 200
    assert client.post("/auth/logout").status_code == 200

    second = register(client, "another@example.com", "Another Fan")
    assert second.status_code == 201
    second_data = client.get("/auth/data").json()
    assert second_data["is_new"] is True
    assert second_data["data"]["watchlist"] == []

    assert client.post("/auth/logout").status_code == 200
    login = client.post("/auth/login", json={
        "email": "FILMFAN@example.com",
        "password": "a-secure-test-password",
    })
    assert login.status_code == 200
    assert client.get("/auth/data").json()["data"]["watchlist"] == saved_data["watchlist"]


def test_logout_revokes_session_and_account_id_is_checked(client):
    response = register(client)
    other_account_id = "not-the-current-account"
    data = {
        "account_id": other_account_id,
        "watchlist": [],
        "history": [],
        "answers": {},
        "feedback": {},
    }
    assert client.put("/auth/data", json=data).status_code == 409
    assert client.post("/auth/logout").status_code == 200
    assert client.get("/auth/data").status_code == 401
    assert client.get("/auth/me").json()["user"] is None
    assert response.json()["user"]["id"] != other_account_id


def test_profile_and_password_can_be_updated(client):
    register(client)
    profile = client.patch("/auth/profile", json={"name": "  New Name  "})
    assert profile.status_code == 200
    assert profile.json()["user"]["name"] == "New Name"

    changed = client.post("/auth/password", json={
        "current_password": "a-secure-test-password",
        "new_password": "another-secure-password",
    })
    assert changed.status_code == 200
    assert client.post("/auth/logout").status_code == 200
    assert client.post("/auth/login", json={
        "email": "filmfan@example.com",
        "password": "a-secure-test-password",
    }).status_code == 401
    assert client.post("/auth/login", json={
        "email": "filmfan@example.com",
        "password": "another-secure-password",
    }).status_code == 200


def test_duplicate_registration_and_invalid_password_are_rejected(client):
    assert register(client).status_code == 201
    duplicate = register(client, "FILMFAN@example.com")
    assert duplicate.status_code == 409

    invalid = client.post("/auth/register", json={
        "email": "new@example.com",
        "name": "New User",
        "password": "short",
    })
    assert invalid.status_code == 422


def test_google_sign_in_creates_passwordless_account_and_session(client, monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-google-client-id")
    monkeypatch.setattr(auth, "verify_google_credential", lambda credential, client_id: {
        "sub": "google-user-1",
        "email": "googlefan@example.com",
        "email_verified": True,
        "name": "Google Fan",
    })

    response = client.post("/auth/google", json={"credential": "test-token"})

    assert response.status_code == 200
    result = response.json()
    assert result["is_new"] is True
    assert result["user"]["email"] == "googlefan@example.com"
    assert result["user"]["has_password"] is False
    assert "httponly" in response.headers["set-cookie"].lower()
    assert client.get("/auth/data").json()["is_new"] is True
    assert client.post("/auth/login", json={
        "email": "googlefan@example.com",
        "password": "a-secure-test-password",
    }).status_code == 401


def test_google_sign_in_links_verified_existing_account(client, monkeypatch):
    registered = register(client)
    user_id = registered.json()["user"]["id"]
    saved_data = {
        "account_id": user_id,
        "watchlist": [{"id": 550, "title": "Fight Club"}],
        "history": [],
        "answers": {},
        "feedback": {},
    }
    assert client.put("/auth/data", json=saved_data).status_code == 200
    assert client.post("/auth/logout").status_code == 200
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-google-client-id")
    monkeypatch.setattr(auth, "verify_google_credential", lambda credential, client_id: {
        "sub": "google-user-2",
        "email": "FILMFAN@example.com",
        "email_verified": True,
        "name": "Different Google Name",
    })

    response = client.post("/auth/google", json={"credential": "test-token"})

    assert response.status_code == 200
    result = response.json()
    assert result["is_new"] is False
    assert result["user"]["id"] == user_id
    assert result["user"]["has_password"] is True
    assert client.get("/auth/data").json()["data"]["watchlist"] == saved_data["watchlist"]
    assert client.post("/auth/login", json={
        "email": "filmfan@example.com",
        "password": "a-secure-test-password",
    }).status_code == 200


def test_google_sign_in_cannot_link_a_second_identity_to_same_email(client, monkeypatch):
    registered = register(client)
    user_id = registered.json()["user"]["id"]
    assert client.post("/auth/logout").status_code == 200
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-google-client-id")
    claims = {
        "sub": "google-user-linked",
        "email": "filmfan@example.com",
        "email_verified": True,
        "name": "Film Fan",
    }
    monkeypatch.setattr(
        auth,
        "verify_google_credential",
        lambda credential, client_id: claims,
    )
    linked = client.post("/auth/google", json={"credential": "test-token"})
    assert linked.status_code == 200
    assert linked.json()["user"]["id"] == user_id
    assert client.post("/auth/logout").status_code == 200

    claims["sub"] = "different-google-user"
    conflict = client.post("/auth/google", json={"credential": "test-token"})

    assert conflict.status_code == 409
    assert conflict.json()["detail"] == "This email is linked to a different Google account."


def test_google_sign_in_requires_configuration_and_verified_email(client, monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "")
    assert client.post("/auth/google", json={"credential": "test-token"}).status_code == 503

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-google-client-id")
    monkeypatch.setattr(auth, "verify_google_credential", lambda credential, client_id: {
        "sub": "google-user-unverified",
        "email": "unverified@example.com",
        "email_verified": False,
        "name": "Unverified",
    })
    response = client.post("/auth/google", json={"credential": "test-token"})
    assert response.status_code == 401
    assert response.json()["detail"] == "Google must provide a verified email address."


def test_legacy_account_schema_migrates_with_password_login(tmp_path, monkeypatch):
    database_path = tmp_path / "legacy.sqlite3"
    monkeypatch.setenv("CINEMATCH_DB_PATH", str(database_path))
    monkeypatch.setattr(accounts, "PBKDF2_ITERATIONS", 1_000)
    with sqlite3.connect(database_path) as connection:
        connection.execute(
            """
            CREATE TABLE users (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL UNIQUE,
                display_name TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        connection.execute(
            "INSERT INTO users VALUES (?, ?, ?, ?, ?)",
            (
                "legacy-user",
                "legacy@example.com",
                "Legacy User",
                accounts._hash_password("legacy-password"),
                "2026-01-01T00:00:00+00:00",
            ),
        )

    result = accounts.login_user("legacy@example.com", "legacy-password")

    assert result is not None
    assert result[0]["id"] == "legacy-user"
    assert result[0]["has_password"] is True
