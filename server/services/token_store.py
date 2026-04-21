import json
import time
from pathlib import Path

TOKENS_FILE = Path(__file__).parent.parent.parent / "tokens.json"


def _load() -> dict:
    if TOKENS_FILE.exists():
        return json.loads(TOKENS_FILE.read_text())
    return {}


def _save(data: dict) -> None:
    TOKENS_FILE.write_text(json.dumps(data, indent=2))


def get_access_token() -> str | None:
    data = _load()
    if data.get("access_token") and time.time() < data.get("expires_at", 0) - 30:
        return data["access_token"]
    return None


def get_refresh_token() -> str | None:
    return _load().get("refresh_token")


def store_tokens(access_token: str, refresh_token: str, expires_in: int) -> None:
    _save({
        "access_token": access_token,
        "refresh_token": refresh_token,
        "expires_at": time.time() + expires_in,
    })


def is_authenticated() -> bool:
    data = _load()
    return bool(data.get("access_token") or data.get("refresh_token"))
