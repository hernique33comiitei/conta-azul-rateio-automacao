from pydantic import BaseModel, field_validator
from typing import Optional


class LinhaRateio(BaseModel):
    valor_do_plano: float
    centro_de_custo: str


class RateioRequest(BaseModel):
    linhas: list[LinhaRateio]
    data_competencia: str   # YYYY-MM-DD
    data_vencimento: str    # YYYY-MM-DD
    descricao: str
    id_fornecedor: str
    conta_financeira: str

    @field_validator("linhas")
    @classmethod
    def linhas_nao_vazias(cls, v: list[LinhaRateio]) -> list[LinhaRateio]:
        if not v:
            raise ValueError("É necessário ao menos uma linha de rateio")
        return v


class RateioCentroCusto(BaseModel):
    id_centro_custo: str
    valor: float


class RateioItem(BaseModel):
    id_categoria: str
    valor: float
    rateio_centro_custo: list[RateioCentroCusto]


class ContasAPagarPayload(BaseModel):
    data_competencia: str
    valor: float
    descricao: str
    id_fornecedor: str
    conta_financeira: str
    rateio: list[RateioItem]
    condicao_pagamento: dict
