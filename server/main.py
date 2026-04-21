import secrets
from urllib.parse import urlencode
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx

from server.models.schemas import RateioRequest
from server.services.rateio_processor import processar_rateio, CentroDeCustoNaoMapeadoError
from server.services import conta_azul_client, token_store
from server.config import settings

app = FastAPI(title="Conta Azul Rateio")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/auth/status")
def auth_status():
    return {"authenticated": token_store.is_authenticated()}


@app.get("/api/auth/url")
def get_auth_url():
    state = secrets.token_hex(16)
    params = urlencode({
        "response_type": "code",
        "client_id": settings.conta_azul_client_id,
        "redirect_uri": settings.conta_azul_redirect_uri,
        "state": state,
        "scope": "openid profile aws.cognito.signin.user.admin",
    })
    url = f"https://auth.contaazul.com/login?{params}"
    return {"url": url, "state": state}


class CallbackBody(BaseModel):
    code: str


@app.post("/api/auth/callback")
async def auth_callback(body: CallbackBody):
    try:
        await conta_azul_client.exchange_code(body.code)
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=400, detail=f"Erro ao trocar código: {e.response.text}")
    return {"ok": True}


@app.post("/api/rateio")
async def inserir_rateio(request: RateioRequest):
    try:
        valor_total, rateio_items = processar_rateio(request.linhas)
    except CentroDeCustoNaoMapeadoError as e:
        raise HTTPException(status_code=422, detail=str(e))

    payload = {
        "data_competencia": request.data_competencia,
        "valor": valor_total,
        "descricao": request.descricao,
        "observacao": request.descricao,
        "contato": request.id_fornecedor,
        "conta_financeira": request.conta_financeira,
        "rateio": [item.model_dump() for item in rateio_items],
        "condicao_pagamento": {
            "parcelas": [
                {
                    "descricao": "Parcela única",
                    "data_vencimento": request.data_vencimento,
                    "nota": "",
                    "conta_financeira": request.conta_financeira,
                    "detalhe_valor": {
                        "valor_bruto": valor_total,
                        "valor_liquido": valor_total,
                    },
                }
            ]
        },
    }

    try:
        resultado = await conta_azul_client.criar_conta_a_pagar(payload)
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=e.response.text)

    import json
    print("\n=== RESPOSTA CONTA AZUL ===")
    print(json.dumps(resultado, indent=2, ensure_ascii=False))
    print("===========================\n")

    return {"sucesso": True, "resultado": resultado, "payload_enviado": payload}


@app.get("/api/categorias")
async def listar_categorias():
    try:
        return await conta_azul_client.listar_categorias()
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=e.response.text)


@app.get("/api/centros-de-custo")
async def listar_centros_de_custo():
    try:
        return await conta_azul_client.listar_centros_de_custo()
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=e.response.text)


@app.get("/api/contas-financeiras")
async def listar_contas_financeiras():
    try:
        return await conta_azul_client.listar_contas_financeiras()
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=e.response.text)


@app.get("/api/fornecedores")
async def listar_fornecedores():
    try:
        return await conta_azul_client.listar_fornecedores()
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
