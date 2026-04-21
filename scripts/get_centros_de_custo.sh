#!/bin/bash

TOKEN=$(python3 -c "import json; print(json.load(open('tokens.json'))['access_token'])")

curl -s -X GET "https://api-v2.contaazul.com/v1/centro-de-custo?pagina=1&tamanho_pagina=100&filtro_rapido=TODOS" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/json" | python3 -m json.tool
