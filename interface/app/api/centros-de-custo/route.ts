import { NextResponse } from 'next/server'

const FASTAPI_URL = process.env.FASTAPI_URL ?? 'http://localhost:8000'

export async function GET() {
  try {
    const res = await fetch(`${FASTAPI_URL}/api/centros-de-custo`, { cache: 'no-store' })
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json(
      { detail: 'Erro ao conectar com o servidor Python' },
      { status: 503 },
    )
  }
}
