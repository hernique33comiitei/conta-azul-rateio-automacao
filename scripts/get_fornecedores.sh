#!/bin/bash

TOKEN=$(python3 -c "import json; print(json.load(open('tokens.json'))['access_token'])")

curl -s "https://api-v2.contaazul.com/v1/pessoas?tipo_perfil=Fornecedor&pagina=1&tamanho_pagina=100" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/json" | python3 -m json.tool
