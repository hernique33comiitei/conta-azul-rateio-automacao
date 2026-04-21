'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type Step = 'loading' | 'ready' | 'submitting' | 'error'

export default function AuthPage() {
  const router = useRouter()
  const [authUrl, setAuthUrl] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<Step>('loading')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    fetch('/api/auth/url')
      .then((r) => r.json())
      .then((d) => {
        setAuthUrl(d.url)
        setStep('ready')
      })
      .catch(() => {
        setErrorMsg('Não foi possível conectar ao servidor. Certifique-se de que o backend está rodando.')
        setStep('error')
      })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!code.trim()) return
    setStep('submitting')
    setErrorMsg('')

    try {
      const res = await fetch('/api/auth/callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrorMsg(data.detail ?? 'Código inválido ou expirado. Tente novamente.')
        setStep('ready')
        return
      }
      router.push('/')
    } catch {
      setErrorMsg('Erro de conexão com o servidor.')
      setStep('ready')
    }
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div className="card">
        <h2 className="text-lg font-semibold text-[#0a3d62] mb-1">Autenticar com Conta Azul</h2>
        <p className="text-sm text-gray-500 mb-6">
          A autenticação precisa ser feita uma única vez. Os tokens serão renovados automaticamente.
        </p>

        {step === 'loading' && (
          <p className="text-sm text-gray-400">Carregando...</p>
        )}

        {step === 'error' && (
          <p className="text-sm text-red-600">{errorMsg}</p>
        )}

        {(step === 'ready' || step === 'submitting') && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-gray-600 mb-2">
                1. Abra o link abaixo e faça login com sua conta ERP da Conta Azul:
              </p>
              <a
                href={authUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-sm text-[#0a3d62] underline break-all"
              >
                Abrir página de autorização →
              </a>
            </div>

            <div>
              <p className="text-sm font-semibold text-gray-600 mb-2">
                2. Após o login, você será redirecionado para uma URL como:
              </p>
              <code className="block text-xs bg-gray-100 rounded px-3 py-2 text-gray-600 break-all">
                https://www.contaazul.com?<strong>code=XXXXXX</strong>&state=...
              </code>
              <p className="text-xs text-gray-400 mt-1">
                Copie apenas o valor do parâmetro <strong>code</strong>.
              </p>
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-600 flex flex-col gap-1.5">
                3. Cole o código aqui:
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Cole o código de autorização..."
                  className="font-normal px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a3d62]/30"
                  disabled={step === 'submitting'}
                />
              </label>
            </div>

            {errorMsg && (
              <p className="text-sm text-red-600">{errorMsg}</p>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={step === 'submitting' || !code.trim()}
            >
              {step === 'submitting' ? 'Autenticando...' : 'Autenticar'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
