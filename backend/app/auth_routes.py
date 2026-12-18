
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from . import user_storage
from .auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)
from .models import RegisterRequest, LoginRequest

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def public_user(user: dict) -> dict:
    return {
        "user_id": user["user_id"],
        "name": user["name"],
        "email": user["email"],
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    email = payload.email

    if user_storage.get_user(email):
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    user = {
        "user_id": str(uuid4()),
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    if not user_storage.create_user(user):
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    token = create_access_token(email)

    return {
        "message": "Account created successfully.",
        "access_token": token,
        "token_type": "bearer",
        "user": public_user(user),
    }


@router.post("/login")
def login(payload: LoginRequest):
    email = payload.email.strip().lower()
    user = user_storage.get_user(email)

    if not user or not verify_password(
        payload.password,
        user["password_hash"],
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(email)

    return {
        "message": "Login successful.",
        "access_token": token,
        "token_type": "bearer",
        "user": public_user(user),
    }


@router.get("/me")
def get_me(email: str = Depends(get_current_user)):
    user = user_storage.get_user(email)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User account not found.",
        )

    return {"user": public_user(user)}
