import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import threading
import time
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator

import psycopg
from psycopg.rows import dict_row

SESSION_TTL_SECONDS = 30 * 24 * 60 * 60
PBKDF2_ITERATIONS = 600_000
_DEFAULT_DATA = {"watchlist": [], "history": [], "answers": {}, "feedback": {}}
_DUMMY_PASSWORD_HASH = None
_POSTGRES_SCHEMA_LOCK = threading.Lock()
_POSTGRES_SCHEMA_INITIALIZED = False


def _database_path() -> Path:
    configured = os.getenv("CINEMATCH_DB_PATH")
    if configured:
        return Path(configured)
    return Path(__file__).resolve().parents[2] / "data" / "cinematch.sqlite3"


@contextmanager
def _connection() -> Iterator["_ConnectionAdapter"]:
    database_url = os.getenv("DATABASE_URL", "").strip()
    is_postgres = bool(database_url)
    if is_postgres:
        if database_url.startswith("postgres://"):
            database_url = f"postgresql://{database_url[len('postgres://'):]}"
        if not database_url.startswith("postgresql://"):
            raise ValueError("DATABASE_URL must be a PostgreSQL connection URL.")
        connection = psycopg.connect(
            database_url,
            row_factory=dict_row,
            connect_timeout=10,
        )
    else:
        path = _database_path()
        path.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(path, timeout=10)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("PRAGMA busy_timeout = 10000")

    adapter = _ConnectionAdapter(connection, is_postgres)
    try:
        if is_postgres:
            _initialize_postgres_schema(connection)
        else:
            _initialize_sqlite_schema(connection)
        yield adapter
        adapter.commit()
    except Exception:
        adapter.rollback()
        raise
    finally:
        adapter.close()


class _ConnectionAdapter:
    def __init__(self, connection: Any, is_postgres: bool):
        self._connection = connection
        self._is_postgres = is_postgres

    def execute(self, query: str, parameters: tuple[Any, ...] = ()) -> Any:
        if self._is_postgres:
            query = query.replace("?", "%s")
        return self._connection.execute(query, parameters)

    def commit(self) -> None:
        self._connection.commit()

    def rollback(self) -> None:
        self._connection.rollback()

    def close(self) -> None:
        self._connection.close()


def _initialize_sqlite_schema(connection: sqlite3.Connection) -> None:
    connection.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT NOT NULL UNIQUE,
            display_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL,
            google_sub TEXT,
            password_enabled INTEGER NOT NULL DEFAULT 1
        );
        CREATE TABLE IF NOT EXISTS auth_sessions (
            token_hash TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at REAL NOT NULL
        );
        CREATE INDEX IF NOT EXISTS auth_sessions_expiry
            ON auth_sessions(expires_at);
        CREATE TABLE IF NOT EXISTS user_data (
            user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            data_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        """
    )
    user_columns = {
        row["name"] for row in connection.execute("PRAGMA table_info(users)")
    }
    if "google_sub" not in user_columns:
        connection.execute("ALTER TABLE users ADD COLUMN google_sub TEXT")
    if "password_enabled" not in user_columns:
        connection.execute(
            "ALTER TABLE users ADD COLUMN password_enabled INTEGER NOT NULL DEFAULT 1"
        )
    connection.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_unique "
        "ON users(google_sub) WHERE google_sub IS NOT NULL"
    )


def _initialize_postgres_schema(connection: psycopg.Connection[Any]) -> None:
    global _POSTGRES_SCHEMA_INITIALIZED
    if _POSTGRES_SCHEMA_INITIALIZED:
        return
    with _POSTGRES_SCHEMA_LOCK:
        if _POSTGRES_SCHEMA_INITIALIZED:
            return
        # Serialize first-time schema creation across backend processes.
        connection.execute("SELECT pg_advisory_xact_lock(527018104693)")
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL UNIQUE,
                display_name TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL,
                google_sub TEXT,
                password_enabled INTEGER NOT NULL DEFAULT 1
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS auth_sessions (
                token_hash TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at DOUBLE PRECISION NOT NULL
            )
            """
        )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS auth_sessions_expiry "
            "ON auth_sessions(expires_at)"
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS user_data (
                user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                data_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        connection.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT")
        connection.execute(
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS "
            "password_enabled INTEGER NOT NULL DEFAULT 1"
        )
        connection.execute(
            "CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_unique "
            "ON users(google_sub) WHERE google_sub IS NOT NULL"
        )
        connection.commit()
        _POSTGRES_SCHEMA_INITIALIZED = True


def _hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS
    )
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def _verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, iterations, salt_hex, digest_hex = encoded.split("$")
        if algorithm != "pbkdf2_sha256":
            return False
        expected = bytes.fromhex(digest_hex)
        actual = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            bytes.fromhex(salt_hex),
            int(iterations),
            dklen=len(expected),
        )
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _public_user(row: Any) -> dict[str, Any]:
    return {
        "id": row["id"],
        "email": row["email"],
        "name": row["display_name"],
        "created_at": row["created_at"],
        "has_password": bool(row["password_enabled"]),
    }


def _insert_session(connection: _ConnectionAdapter, user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    connection.execute(
        "INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
        (_token_hash(token), user_id, time.time() + SESSION_TTL_SECONDS),
    )
    connection.execute("DELETE FROM auth_sessions WHERE expires_at <= ?", (time.time(),))
    return token


def register_user(email: str, name: str, password: str) -> tuple[dict[str, Any], str]:
    normalized_email = email.strip().casefold()
    user_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    password_hash = _hash_password(password)
    try:
        with _connection() as connection:
            connection.execute(
                "INSERT INTO users (id, email, display_name, password_hash, created_at) "
                "VALUES (?, ?, ?, ?, ?)",
                (user_id, normalized_email, name.strip(), password_hash, created_at),
            )
            token = _insert_session(connection, user_id)
            row = connection.execute(
                "SELECT id, email, display_name, created_at, password_enabled "
                "FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()
            return _public_user(row), token
    except (sqlite3.IntegrityError, psycopg.IntegrityError) as exc:
        raise ValueError("An account with this email already exists.") from exc


def login_user(email: str, password: str) -> tuple[dict[str, Any], str] | None:
    normalized_email = email.strip().casefold()
    with _connection() as connection:
        row = connection.execute(
            "SELECT id, email, display_name, password_hash, created_at, password_enabled "
            "FROM users WHERE email = ?",
            (normalized_email,),
        ).fetchone()
        password_hash = (
            row["password_hash"]
            if row is not None and row["password_enabled"]
            else _dummy_password_hash()
        )
        password_matches = _verify_password(password, password_hash)
        if row is None or not row["password_enabled"] or not password_matches:
            return None
        token = _insert_session(connection, row["id"])
        return _public_user(row), token


def login_google_user(
    google_sub: str, email: str, name: str
) -> tuple[dict[str, Any], str, bool]:
    normalized_email = email.strip().casefold()
    display_name = name.strip()[:60] or normalized_email.split("@", 1)[0][:60]
    new_user_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()

    with _connection() as connection:
        row = connection.execute(
            "SELECT id, email, display_name, created_at, google_sub, password_enabled "
            "FROM users WHERE google_sub = ?",
            (google_sub,),
        ).fetchone()
        is_new = False

        if row is None:
            row = connection.execute(
                "SELECT id, email, display_name, created_at, google_sub, password_enabled "
                "FROM users WHERE email = ?",
                (normalized_email,),
            ).fetchone()

            if row is not None:
                if row["google_sub"] not in (None, google_sub):
                    raise ValueError("This email is linked to a different Google account.")
                connection.execute(
                    "UPDATE users SET google_sub = ? WHERE id = ?",
                    (google_sub, row["id"]),
                )
            else:
                password_hash = _hash_password(secrets.token_urlsafe(32))
                connection.execute(
                    """
                    INSERT INTO users (
                        id, email, display_name, password_hash, created_at,
                        google_sub, password_enabled
                    ) VALUES (?, ?, ?, ?, ?, ?, 0)
                    ON CONFLICT DO NOTHING
                    """,
                    (
                        new_user_id,
                        normalized_email,
                        display_name,
                        password_hash,
                        created_at,
                        google_sub,
                    ),
                )
                row = connection.execute(
                    "SELECT id, email, display_name, created_at, google_sub, password_enabled "
                    "FROM users WHERE google_sub = ?",
                    (google_sub,),
                ).fetchone()
                if row is None:
                    row = connection.execute(
                        "SELECT id, email, display_name, created_at, google_sub, password_enabled "
                        "FROM users WHERE email = ?",
                        (normalized_email,),
                    ).fetchone()
                    if row is None or row["google_sub"] not in (None, google_sub):
                        raise ValueError("This email is linked to a different Google account.")
                    if row["google_sub"] is None:
                        connection.execute(
                            "UPDATE users SET google_sub = ? WHERE id = ?",
                            (google_sub, row["id"]),
                        )
                else:
                    is_new = row["id"] == new_user_id

        row = connection.execute(
            "SELECT id, email, display_name, created_at, google_sub, password_enabled "
            "FROM users WHERE google_sub = ?",
            (google_sub,),
        ).fetchone()
        if row is None:
            raise RuntimeError("Could not create or link the Google account.")

        token = _insert_session(connection, row["id"])
        return _public_user(row), token, is_new


def _dummy_password_hash() -> str:
    global _DUMMY_PASSWORD_HASH
    if _DUMMY_PASSWORD_HASH is None:
        _DUMMY_PASSWORD_HASH = _hash_password(secrets.token_urlsafe(32))
    return _DUMMY_PASSWORD_HASH


def user_for_session(token: str | None) -> dict[str, str] | None:
    if not token:
        return None
    with _connection() as connection:
        row = connection.execute(
            """
            SELECT users.id, users.email, users.display_name, users.created_at,
                users.password_enabled
            FROM auth_sessions
            JOIN users ON users.id = auth_sessions.user_id
            WHERE auth_sessions.token_hash = ? AND auth_sessions.expires_at > ?
            """,
            (_token_hash(token), time.time()),
        ).fetchone()
        return _public_user(row) if row else None


def revoke_session(token: str | None) -> None:
    if not token:
        return
    with _connection() as connection:
        connection.execute(
            "DELETE FROM auth_sessions WHERE token_hash = ?", (_token_hash(token),)
        )


def get_user_data(user_id: str) -> tuple[dict[str, Any], bool]:
    with _connection() as connection:
        row = connection.execute(
            "SELECT data_json FROM user_data WHERE user_id = ?", (user_id,)
        ).fetchone()
        if row is None:
            return dict(_DEFAULT_DATA), True
        data = json.loads(row["data_json"])
        return {**_DEFAULT_DATA, **data}, False


def save_user_data(user_id: str, data: dict[str, Any]) -> None:
    with _connection() as connection:
        connection.execute(
            """
            INSERT INTO user_data (user_id, data_json, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                data_json = excluded.data_json,
                updated_at = excluded.updated_at
            """,
            (
                user_id,
                json.dumps(data, ensure_ascii=False, separators=(",", ":")),
                datetime.now(timezone.utc).isoformat(),
            ),
        )


def update_display_name(user_id: str, name: str) -> dict[str, Any]:
    with _connection() as connection:
        connection.execute(
            "UPDATE users SET display_name = ? WHERE id = ?", (name.strip(), user_id)
        )
        row = connection.execute(
            "SELECT id, email, display_name, created_at, password_enabled "
            "FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        if row is None:
            raise LookupError("Account not found.")
        return _public_user(row)


def change_password(
    user_id: str, current_password: str, new_password: str, session_token: str
) -> bool:
    with _connection() as connection:
        row = connection.execute(
            "SELECT password_hash, password_enabled FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        if (
            row is None
            or not row["password_enabled"]
            or not _verify_password(current_password, row["password_hash"])
        ):
            return False
        connection.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (_hash_password(new_password), user_id),
        )
        connection.execute(
            "DELETE FROM auth_sessions WHERE user_id = ? AND token_hash != ?",
            (user_id, _token_hash(session_token)),
        )
        return True
