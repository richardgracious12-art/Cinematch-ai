import re
import os
from pathlib import Path
from typing import Any, Literal

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field, field_validator

from app.services import accounts

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

router = APIRouter(prefix="/auth", tags=["accounts"])
SESSION_COOKIE = "cinematch_session"


class RegisterRequest(BaseModel):
    email: str = Field(max_length=254)
    name: str = Field(min_length=1, max_length=60)
    password: str = Field(min_length=10, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        normalized = value.strip()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized):
            raise ValueError("Enter a valid email address.")
        return normalized

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Enter your name.")
        return normalized


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)


class GoogleLoginRequest(BaseModel):
    credential: str = Field(min_length=1, max_length=8192)


class ProfileRequest(BaseModel):
    name: str = Field(min_length=1, max_length=60)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Enter your name.")
        return normalized


class PasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=10, max_length=128)


class AccountDataRequest(BaseModel):
    account_id: str
    watchlist: list[dict[str, Any]] = Field(default_factory=list, max_length=1000)
    history: list[dict[str, Any]] = Field(default_factory=list, max_length=1000)
    answers: dict[str, bool] = Field(default_factory=dict, max_length=2000)
    feedback: dict[str, dict[str, Any]] = Field(default_factory=dict, max_length=2000)


def _session_cookie_settings() -> tuple[bool, Literal["lax", "strict", "none"]]:
    secure_value = os.getenv("CINEMATCH_COOKIE_SECURE", "false").casefold()
    if secure_value not in {"true", "false"}:
        raise ValueError("CINEMATCH_COOKIE_SECURE must be 'true' or 'false'.")
    secure = secure_value == "true"
    same_site_value = os.getenv("CINEMATCH_COOKIE_SAMESITE", "lax").casefold()
    if same_site_value == "lax":
        same_site: Literal["lax", "strict", "none"] = "lax"
    elif same_site_value == "strict":
        same_site = "strict"
    elif same_site_value == "none":
        same_site = "none"
    else:
        raise ValueError("CINEMATCH_COOKIE_SAMESITE must be 'lax', 'strict', or 'none'.")
    if same_site == "none" and not secure:
        raise ValueError("CINEMATCH_COOKIE_SECURE must be true when SameSite is 'none'.")
    return secure, same_site


def _set_session_cookie(response: Response, token: str) -> None:
    secure, same_site = _session_cookie_settings()
    response.set_cookie(
        key=SESSION_COOKIE,
        value=token,
        max_age=accounts.SESSION_TTL_SECONDS,
        httponly=True,
        secure=secure,
        samesite=same_site,
        path="/",
    )


def _require_user(request: Request) -> dict[str, Any]:
    user = accounts.user_for_session(request.cookies.get(SESSION_COOKIE))
    if user is None:
        raise HTTPException(status_code=401, detail="Sign in to continue.")
    return user


class InvalidGoogleCredential(Exception):
    pass


class GoogleVerificationUnavailable(Exception):
    pass


def verify_google_credential(credential: str, client_id: str) -> dict[str, Any]:
    from google.auth.exceptions import GoogleAuthError
    from google.auth.transport.requests import Request as GoogleRequest
    from google.oauth2.id_token import verify_oauth2_token
    from requests.exceptions import RequestException

    try:
        return verify_oauth2_token(
            credential,
            GoogleRequest(),
            audience=client_id,
        )
    except ValueError as exc:
        raise InvalidGoogleCredential from exc
    except (GoogleAuthError, RequestException) as exc:
        raise GoogleVerificationUnavailable from exc


@router.post("/register", status_code=201)
def register(body: RegisterRequest, response: Response):
    try:
        user, token = accounts.register_user(body.email, body.name, body.password)
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    _set_session_cookie(response, token)
    return {"user": user}


@router.post("/google")
def google_login(body: GoogleLoginRequest, response: Response):
    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    if not client_id:
        raise HTTPException(
            status_code=503,
            detail="Google sign-in is not configured on this server.",
        )

    try:
        claims = verify_google_credential(body.credential, client_id)
    except InvalidGoogleCredential as exc:
        raise HTTPException(
            status_code=401,
            detail="Google could not verify this sign-in. Please try again.",
        ) from exc
    except GoogleVerificationUnavailable as exc:
        raise HTTPException(
            status_code=503,
            detail="Google sign-in is temporarily unavailable.",
        ) from exc

    subject = claims.get("sub")
    email = claims.get("email")
    if (
        not isinstance(subject, str)
        or not subject
        or len(subject) > 255
        or not isinstance(email, str)
        or claims.get("email_verified") is not True
    ):
        raise HTTPException(
            status_code=401,
            detail="Google must provide a verified email address.",
        )

    try:
        normalized_email = RegisterRequest.validate_email(email)
    except ValueError as exc:
        raise HTTPException(
            status_code=401,
            detail="Google did not provide a valid email address.",
        ) from exc

    name = claims.get("name")
    if not isinstance(name, str) or not name.strip():
        name = normalized_email.split("@", 1)[0]

    try:
        user, token, is_new = accounts.login_google_user(
            subject,
            normalized_email,
            name,
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

    _set_session_cookie(response, token)
    return {"user": user, "is_new": is_new}


@router.post("/login")
def login(body: LoginRequest, response: Response):
    result = accounts.login_user(body.email, body.password)
    if result is None:
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    user, token = result
    _set_session_cookie(response, token)
    return {"user": user}


@router.post("/logout")
def logout(request: Request, response: Response):
    accounts.revoke_session(request.cookies.get(SESSION_COOKIE))
    secure, same_site = _session_cookie_settings()
    response.delete_cookie(
        key=SESSION_COOKIE,
        path="/",
        httponly=True,
        secure=secure,
        samesite=same_site,
    )
    return {"ok": True}


@router.get("/me")
def current_session(request: Request):
    return {"user": accounts.user_for_session(request.cookies.get(SESSION_COOKIE))}


@router.get("/data")
def get_data(user: dict[str, Any] = Depends(_require_user)):
    data, is_new = accounts.get_user_data(user["id"])
    return {"data": data, "is_new": is_new}


@router.put("/data")
def put_data(body: AccountDataRequest, user: dict[str, Any] = Depends(_require_user)):
    if body.account_id != user["id"]:
        raise HTTPException(status_code=409, detail="The active account changed. Please retry.")
    data = body.model_dump(exclude={"account_id"})
    accounts.save_user_data(user["id"], data)
    return {"ok": True}


@router.patch("/profile")
def update_profile(body: ProfileRequest, user: dict[str, Any] = Depends(_require_user)):
    try:
        updated_user = accounts.update_display_name(user["id"], body.name)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"user": updated_user}


@router.post("/password")
def update_password(
    body: PasswordRequest,
    request: Request,
    user: dict[str, Any] = Depends(_require_user),
):
    token = request.cookies.get(SESSION_COOKIE)
    if not token or not accounts.change_password(
        user["id"], body.current_password, body.new_password, token
    ):
        raise HTTPException(status_code=400, detail="The current password is incorrect.")
    return {"ok": True}
