from collections import defaultdict
from server.models.schemas import LinhaRateio, RateioItem, RateioCentroCusto
from server.mappings.categorias import ID_CATEGORIA_PLANO_SAUDE
from server.mappings.centros_de_custo import CENTROS_DE_CUSTO_MAP


class CentroDeCustoNaoMapeadoError(Exception):
    pass


def processar_rateio(linhas: list[LinhaRateio]) -> tuple[float, list[RateioItem]]:
    """
    Agrupa todas as linhas sob a categoria fixa (plano de saúde),
    mapeando os centros de custo pelo nome.
    Retorna (valor_total, lista_de_rateio_items).
    """
    nao_mapeados = [
        l.centro_de_custo.strip()
        for l in linhas
        if l.centro_de_custo.strip() not in CENTROS_DE_CUSTO_MAP
    ]
    if nao_mapeados:
        unicos = list(dict.fromkeys(nao_mapeados))
        raise CentroDeCustoNaoMapeadoError(
            f"Centros de custo sem mapeamento: {', '.join(unicos)}"
        )

    centros: dict[str, float] = defaultdict(float)
    for linha in linhas:
        id_cc = CENTROS_DE_CUSTO_MAP[linha.centro_de_custo.strip()]
        centros[id_cc] += linha.valor_do_plano

    valor_total = round(sum(centros.values()), 2)

    rateio_items = [
        RateioItem(
            id_categoria=ID_CATEGORIA_PLANO_SAUDE,
            valor=valor_total,
            rateio_centro_custo=[
                RateioCentroCusto(id_centro_custo=id_cc, valor=round(valor, 2))
                for id_cc, valor in centros.items()
            ],
        )
    ]

    return valor_total, rateio_items
