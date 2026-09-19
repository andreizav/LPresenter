import os
import time
import json
import hmac
import hashlib
import base64
import secrets
from typing import Optional
from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, EmailStr

from database import get_db
from models import User

router = APIRouter(prefix="/api/auth", tags=["auth"])

JWT_SECRET = os.getenv("JWT_SECRET", "lpresenter-jwt-secret-key-production-change")
JWT_EXPIRE_SECONDS = 7 * 24 * 3600  # 7 days


# ============================================================================
# Password Hashing & JWT Utilities (PBKDF2-HMAC-SHA256 + HMAC-SHA256 JWT)
# ============================================================================

def hash_password(password: str) -> str:
    """Hash password using PBKDF2-HMAC-SHA256 with random 16-byte salt."""
    salt = secrets.token_bytes(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 100_000)
    return f"{salt.hex()}${key.hex()}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against salt$hash string."""
    try:
        salt_hex, key_hex = hashed_password.split("$", 1)
        salt = bytes.fromhex(salt_hex)
        expected_key = bytes.fromhex(key_hex)
        key = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt, 100_000)
        return hmac.compare_digest(key, expected_key)
    except Exception:
        return False


def base64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("utf-8").rstrip("=")


def base64url_decode(data_str: str) -> bytes:
    padding = 4 - (len(data_str) % 4)
    if padding != 4:
        data_str += "=" * padding
    return base64.urlsafe_b64decode(data_str)


def create_jwt_token(payload: dict) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload_copy = dict(payload)
    if "exp" not in payload_copy:
        payload_copy["exp"] = int(time.time()) + JWT_EXPIRE_SECONDS
    if "iat" not in payload_copy:
        payload_copy["iat"] = int(time.time())

    header_bytes = json.dumps(header, separators=(",", ":")).encode("utf-8")
    payload_bytes = json.dumps(payload_copy, separators=(",", ":")).encode("utf-8")

    header_b64 = base64url_encode(header_bytes)
    payload_b64 = base64url_encode(payload_bytes)

    signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")
    signature = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    signature_b64 = base64url_encode(signature)

    return f"{header_b64}.{payload_b64}.{signature_b64}"


def decode_jwt_token(token: str) -> Optional[dict]:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        header_b64, payload_b64, signature_b64 = parts
        signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")
        expected_sig = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
        provided_sig = base64url_decode(signature_b64)

        if not hmac.compare_digest(expected_sig, provided_sig):
            return None

        payload = json.loads(base64url_decode(payload_b64).decode("utf-8"))
        if "exp" in payload and payload["exp"] < time.time():
            return None

        return payload
    except Exception:
        return None


# ============================================================================
# Pydantic Schemas
# ============================================================================

class UserDto(BaseModel):
    id: str
    email: str
    displayName: str
    role: str
    avatarUrl: Optional[str] = None
    created_at: Optional[datetime] = None


class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    email: str
    password: str
    displayName: Optional[str] = None


class GoogleLoginRequest(BaseModel):
    email: str
    name: Optional[str] = None
    avatar: Optional[str] = None
    googleId: Optional[str] = None


class AuthResponse(BaseModel):
    token: str
    user: UserDto


def user_to_dto(user: User) -> UserDto:
    return UserDto(
        id=str(user.id),
        email=user.email,
        displayName=user.display_name,
        role=user.role,
        avatarUrl=user.avatar_url or "assets/images/face-7.jpg",
        created_at=user.created_at
    )


# ============================================================================
# Auth Endpoints
# ============================================================================

@router.post("/login", response_model=AuthResponse)
async def login(req: LoginRequest, db: AsyncSession = Depends(get_db)):
    email_clean = req.email.strip().lower()
    stmt = select(User).where(User.email == email_clean)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or not user.hashed_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if not verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    token = create_jwt_token({
        "sub": str(user.id),
        "email": user.email,
        "name": user.display_name,
        "role": user.role
    })

    return AuthResponse(token=token, user=user_to_dto(user))


@router.post("/register", response_model=AuthResponse)
async def register(req: RegisterRequest, db: AsyncSession = Depends(get_db)):
    email_clean = req.email.strip().lower()
    stmt = select(User).where(User.email == email_clean)
    result = await db.execute(stmt)
    existing = result.scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email already exists"
        )

    display_name = req.displayName.strip() if req.displayName else email_clean.split("@")[0].title()
    new_user = User(
        email=email_clean,
        display_name=display_name,
        hashed_password=hash_password(req.password),
        role="user"
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)

    token = create_jwt_token({
        "sub": str(new_user.id),
        "email": new_user.email,
        "name": new_user.display_name,
        "role": new_user.role
    })

    return AuthResponse(token=token, user=user_to_dto(new_user))


@router.post("/google", response_model=AuthResponse)
async def google_login(req: GoogleLoginRequest, db: AsyncSession = Depends(get_db)):
    email_clean = req.email.strip().lower()
    stmt = select(User).where(User.email == email_clean)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        display_name = req.name.strip() if req.name else email_clean.split("@")[0].title()
        user = User(
            email=email_clean,
            display_name=display_name,
            avatar_url=req.avatar,
            role="user"
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
    else:
        # Update avatar or name if provided and not set
        if req.avatar and not user.avatar_url:
            user.avatar_url = req.avatar
            await db.commit()

    token = create_jwt_token({
        "sub": str(user.id),
        "email": user.email,
        "name": user.display_name,
        "role": user.role,
        "provider": "google"
    })

    return AuthResponse(token=token, user=user_to_dto(user))


@router.get("/me", response_model=UserDto)
async def get_me(authorization: Optional[str] = Header(None), db: AsyncSession = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header"
        )

    token = authorization.split(" ", 1)[1]
    payload = decode_jwt_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is invalid or expired"
        )

    try:
        user_id = UUID(payload["sub"])
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user ID in token"
        )

    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    return user_to_dto(user)
