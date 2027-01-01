import hmac
from fastapi import Header, HTTPException, status
from app.config import INTERNAL_API_KEY


def verify_internal_key(x_internal_key: str | None = Header(default=None)):
    """
    Protects internal extraction endpoints so only the Express backend can call them.
    Fails closed if INTERNAL_API_KEY is not configured.
    """
    if not INTERNAL_API_KEY or INTERNAL_API_KEY.startswith("replace-with-"):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="INTERNAL_API_KEY is not configured in doc-service/.env.",
        )

    if not x_internal_key or not hmac.compare_digest(x_internal_key, INTERNAL_API_KEY):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-Internal-Key header.",
        )
