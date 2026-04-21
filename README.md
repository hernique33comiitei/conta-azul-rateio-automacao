# Conta Azul - Rateio de Plano de Saúde

Integração com a API da Conta Azul para lançamento de contas a pagar com rateio por centro de custo. O usuário cola os dados da planilha diretamente na interface, seleciona fornecedor e conta financeira, e o sistema registra o evento financeiro automaticamente.

https://github.com/user-attachments/assets/43277d62-aaa8-47d7-8056-76eb6db99f70

---

## Pré-requisitos

- Python 3.11+
- Node.js 18+
- [uv](https://docs.astral.sh/uv/getting-started/installation/)
- Credenciais OAuth2 da Conta Azul (Client ID e Client Secret)

---

## Configuração inicial

### 1. Variáveis de ambiente

Copie os arquivos de exemplo e preencha com suas credenciais:

```bash
cp .env.example .env
cp interface/.env.local.example interface/.env.local
```

**.env** (backend):
```env
CONTA_AZUL_CLIENT_ID=seu_client_id
CONTA_AZUL_CLIENT_SECRET=seu_client_secret
# CONTA_AZUL_REDIRECT_URI=https://www.contaazul.com  # padrão para apps de desenvolvimento
```

**interface/.env.local** (frontend):
```env
FASTAPI_URL=http://localhost:8000
```

### 2. Instalar dependências Python

```bash
uv sync
```

### 3. Configurar os mapeamentos

Antes de usar o sistema, preencha os mapeamentos em `server/mappings/`:

**a) Categoria (plano de saúde)**

Execute o script abaixo e copie o `id` da categoria encontrada:

```bash
chmod +x scripts/get_categorias.sh
./scripts/get_categorias.sh
```

Cole o UUID em `server/mappings/categorias.py`:
```python
ID_CATEGORIA_PLANO_SAUDE: str = "uuid-aqui"
```

> [!WARNING]
> O UUID informado deve corresponder **exatamente** à categoria com o nome **"Plano de Saúde Colaboradores"**. Usar uma categoria incorreta resultará em lançamentos classificados de forma errada no Conta Azul.

**b) Centros de custo**

Execute o script abaixo e mapeie os nomes (conforme vêm na planilha) para os UUIDs retornados:

```bash
chmod +x scripts/get_centros_de_custo.sh
./scripts/get_centros_de_custo.sh
```

Cole em `server/mappings/centros_de_custo.py`:
```python
CENTROS_DE_CUSTO_MAP: dict[str, str] = {
    "Nome do Centro de Custo": "uuid-do-centro-de-custo",
}
```

---

## Rodando o projeto

```bash
chmod +x dev.sh
./dev.sh
```

Isso inicia:
- **Frontend** (Next.js) em `http://localhost:3000`
- **Backend** (FastAPI) em `http://localhost:8000`

---

## Autenticação

Na primeira execução, acesse `http://localhost:3000/auth` e siga os passos:

1. Clique em **Abrir página de autorização** — você será redirecionado para o login da Conta Azul
2. Após autorizar, copie o valor do parâmetro `code` da URL de retorno
3. Cole o código no campo e clique em **Autenticar**

Os tokens são renovados automaticamente a partir daí.

---

## Scripts utilitários

Todos os scripts leem o token de `tokens.json` gerado após a autenticação. Execute-os a partir da raiz do projeto.

| Script | Descrição |
|---|---|
| `./scripts/get_categorias.sh` | Lista categorias (filtra por "plano") |
| `./scripts/get_centros_de_custo.sh` | Lista todos os centros de custo |
| `./scripts/get_contas_financeiras.sh` | Lista contas financeiras |
| `./scripts/get_fornecedores.sh` | Lista fornecedores cadastrados |
| `./scripts/get_protocolo.sh <id>` | Consulta status de um protocolo assíncrono |

---

## Estrutura do projeto

```
.
├── server/                  # Backend FastAPI
│   ├── main.py              # Rotas da API
│   ├── config.py            # Configurações e variáveis de ambiente
│   ├── mappings/            # Mapeamentos que precisam ser preenchidos
│   │   ├── categorias.py    # ID da categoria padrão (plano de saúde)
│   │   └── centros_de_custo.py  # Nome → UUID dos centros de custo
│   ├── models/              # Schemas Pydantic
│   └── services/            # Lógica de negócio e cliente HTTP
├── interface/               # Frontend Next.js
├── scripts/                 # Scripts curl para consulta à API
├── pyproject.toml           # Dependências e configuração Python (uv)
├── dev.sh                   # Inicia frontend e backend juntos
└── .env.example             # Variáveis de ambiente necessárias
```
