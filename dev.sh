#!/bin/bash

if [ ! -d "interface/node_modules" ]; then
  echo "Instalando dependências Node..."
  npm install --prefix interface
fi

npm run dev --prefix interface &
uv run serve
