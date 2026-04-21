import base64
import httpx
from fastapi import HTTPException
from server.config import settings
from server.services import token_store

BASE_URL = "https://api-v2.contaazul.com"
AUTH_URL = "https://auth.contaazul.com/oauth2/token"


def _basic_auth() -> str:
    raw = f"{settings.conta_azul_client_id}:{settings.conta_azul_client_secret}"
    return base64.b64encode(raw.encode()).decode()


async def _get_access_token() -> str:
    cached = token_store.get_access_token()
    if cached:
        return cached

    refresh = token_store.get_refresh_token()
    if not refresh:
        raise HTTPException(status_code=401, detail="not_authenticated")

    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(
            AUTH_URL,
            headers={
                "Authorization": f"Basic {_basic_auth()}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data={"grant_type": "refresh_token", "refresh_token": refresh},
        )

    if response.status_code == 400 and "invalid_grant" in response.text:
        raise HTTPException(status_code=401, detail="not_authenticated")

    response.raise_for_status()
    result = response.json()

    token_store.store_tokens(
        access_token=result["access_token"],
        refresh_token=result.get("refresh_token", refresh),
        expires_in=result.get("expires_in", 3600),
    )
    return result["access_token"]


async def exchange_code(code: str) -> None:
    redirect_uri = settings.conta_azul_redirect_uri
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(
            AUTH_URL,
            headers={
                "Authorization": f"Basic {_basic_auth()}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data={
                "grant_type": "authorization_code",
                "code": code,
                "redirect_uri": redirect_uri,
            },
        )
    response.raise_for_status()
    result = response.json()
    token_store.store_tokens(
        access_token=result["access_token"],
        refresh_token=result["refresh_token"],
        expires_in=result.get("expires_in", 3600),
    )


async def _headers() -> dict[str, str]:
    token = await _get_access_token()
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


async def criar_conta_a_pagar(payload: dict) -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            f"{BASE_URL}/v1/financeiro/eventos-financeiros/contas-a-pagar",
            json=payload,
            headers=await _headers(),
        )
        response.raise_for_status()
        return response.json()


async def listar_contas_financeiras() -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.get(
            f"{BASE_URL}/v1/conta-financeira?pagina=1&tamanho_pagina=100&apenas_ativo=false",
            headers=await _headers(),
        )
        response.raise_for_status()
        return response.json()


async def listar_fornecedores() -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.get(
            f"{BASE_URL}/v1/pessoas?tipo_perfil=Fornecedor&pagina=1&tamanho_pagina=100",
            headers=await _headers(),
        )
        response.raise_for_status()
        return response.json()


async def listar_categorias() -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.get(
            f"{BASE_URL}/v1/financeiro/categorias",
            headers=await _headers(),
        )
        response.raise_for_status()
        return response.json()


async def listar_centros_de_custo() -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.get(
            f"{BASE_URL}/v1/financeiro/centros-de-custo",
            headers=await _headers(),
        )
        response.raise_for_status()
        return response.json()
