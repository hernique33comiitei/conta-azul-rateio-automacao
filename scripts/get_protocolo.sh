#!/bin/bash

if [ -z "$1" ]; then
  echo "Uso: ./get_protocolo.sh <id-do-protocolo>"
  exit 1
fi

TOKEN=$(python3 -c "import json; print(json.load(open('tokens.json'))['access_token'])")

curl -s "https://api-v2.contaazul.com/v1/protocolo/$1" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/json" | python3 -m json.tool
