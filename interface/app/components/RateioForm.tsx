'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

type Linha = {
  valor_do_plano: number
  centro_de_custo: string
}

type Campos = {
  data_competencia: string
  data_vencimento: string
  descricao: string
  id_fornecedor: string
  conta_financeira: string
}

type SelectOption = { id: string; label: string }

type StatusType = 'idle' | 'loading' | 'success' | 'error'
type Status = { type: StatusType; message: string }

const FIELDS: {
  key: keyof Campos
  label: string
  type: string
  placeholder?: string
  full?: boolean
}[] = [
  { key: 'data_competencia', label: 'Data de Competência', type: 'date' },
  { key: 'data_vencimento', label: 'Data de Vencimento', type: 'date' },
  {
    key: 'descricao',
    label: 'Descrição',
    type: 'text',
    placeholder: 'Ex: Pagamento de fornecedor',
    full: true,
  },
]

const STATUS_CLASSES: Record<Exclude<StatusType, 'idle'>, string> = {
  loading: 'bg-yellow-50 text-yellow-800',
  success: 'bg-green-50 text-green-800',
  error: 'bg-red-50 text-red-800',
}

export default function RateioForm() {
  const router = useRouter()
  const [rawInput, setRawInput] = useState('')
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [parseError, setParseError] = useState('')
  const [campos, setCampos] = useState<Campos>({
    data_competencia: '',
    data_vencimento: '',
    descricao: '',
    id_fornecedor: '',
    conta_financeira: '',
  })
  const [status, setStatus] = useState<Status>({ type: 'idle', message: '' })
  const [resultado, setResultado] = useState<Record<string, unknown> | null>(null)
  const [fornecedores, setFornecedores] = useState<SelectOption[]>([])
  const [contasFinanceiras, setContasFinanceiras] = useState<SelectOption[]>([])

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) => { if (!d.authenticated) router.push('/auth') })
      .catch(() => {})
  }, [router])

  useEffect(() => {
    fetch('/api/fornecedores')
      .then((r) => r.json())
      .then((d) => {
        const itens = d.items ?? d.itens ?? []
        setFornecedores(itens.map((f: { id: string; nome: string }) => ({
          id: f.id,
          label: f.nome,
        })))
      })
      .catch(() => {})

    fetch('/api/contas-financeiras')
      .then((r) => r.json())
      .then((d) => {
        const itens = d.itens ?? []
        setContasFinanceiras(itens.map((c: { id: string; nome: string }) => ({
          id: c.id,
          label: c.nome,
        })))
      })
      .catch(() => {})
  }, [])

  function parseTSV() {
    setParseError('')
    const rows = rawInput.trim().split('\n').map((l) => l.trim()).filter(Boolean)
    const parsed: Linha[] = []

    for (const [i, row] of rows.entries()) {
      const cols = row.split('\t')
      if (cols.length < 2) {
        setParseError(`Linha ${i + 1}: esperadas 2 colunas separadas por tab`)
        setLinhas([])
        return
      }
      const valor = parseFloat(cols[0].replace(',', '.').replace(/[^\d.-]/g, ''))
      if (isNaN(valor)) {
        setParseError(`Linha ${i + 1}: "${cols[0]}" não é um número válido`)
        setLinhas([])
        return
      }
      parsed.push({
        valor_do_plano: valor,
        centro_de_custo: cols[1].trim(),
      })
    }

    setLinhas(parsed)
  }

  async function enviar() {
    if (!linhas.length) {
      setStatus({ type: 'error', message: 'Pré-visualize as linhas antes de enviar.' })
      return
    }

    for (const { key, label } of FIELDS) {
      if (!campos[key].trim()) {
        setStatus({ type: 'error', message: `Campo obrigatório não preenchido: ${label}` })
        return
      }
    }

    setStatus({ type: 'loading', message: 'Enviando...' })
    setResultado(null)

    try {
      const res = await fetch('/api/rateio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linhas, ...campos }),
      })
      const data = await res.json()

      if (res.status === 401) {
        router.push('/auth')
        return
      }

      if (!res.ok) {
        const detalhe = typeof data.detail === 'string' ? data.detail : JSON.stringify(data)
        setStatus({ type: 'error', message: `Erro ${res.status}: ${detalhe}` })
        return
      }

      setStatus({ type: 'success', message: 'Rateio inserido com sucesso!' })
      setResultado(data)
    } catch (err) {
      setStatus({ type: 'error', message: `Erro de conexão: ${(err as Error).message}` })
    }
  }

  const total = linhas.reduce((acc, l) => acc + l.valor_do_plano, 0)

  return (
    <div className="space-y-6">
      {/* Step 1 */}
      <section className="card">
        <h2>1. Cole os dados da planilha</h2>
        <p className="text-sm text-gray-500 mb-3 leading-relaxed">
          Copie as linhas do Sheets/Excel. Colunas esperadas (separadas por tab):{' '}
          <strong>valor do plano &nbsp;|&nbsp; centro de custo</strong>
        </p>
        <textarea
          className="w-full font-mono text-sm p-3 border border-gray-300 rounded-lg resize-y h-36 mb-3 focus:outline-none focus:ring-2 focus:ring-[#0a3d62]/30"
          placeholder="Cole aqui o conteúdo copiado da planilha..."
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
        />
        <button className="btn-secondary" onClick={parseTSV}>
          Pré-visualizar linhas
        </button>

        {parseError && <p className="mt-2 text-red-600 text-sm">{parseError}</p>}

        {linhas.length > 0 && (
          <div className="mt-5">
            <p className="text-sm font-semibold text-gray-500 mb-2">Linhas reconhecidas</p>
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    <th className="px-3 py-2 border-b text-gray-500 font-semibold w-10">#</th>
                    <th className="px-3 py-2 border-b text-gray-500 font-semibold">Valor do Plano</th>
                    <th className="px-3 py-2 border-b text-gray-500 font-semibold">Centro de Custo</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-3 py-2 border-b text-gray-400">{i + 1}</td>
                      <td className="px-3 py-2 border-b">R$ {l.valor_do_plano.toFixed(2)}</td>
                      <td className="px-3 py-2 border-b">{l.centro_de_custo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#0a3d62]">
              Total: R$ {total.toFixed(2)} — {linhas.length} linha(s)
            </p>
          </div>
        )}
      </section>

      {/* Step 2 */}
      <section className="card">
        <h2>2. Dados do lançamento</h2>
        <div className="grid grid-cols-2 gap-4">
          {FIELDS.map(({ key, label, type, placeholder, full }) => (
            <label
              key={key}
              className={`flex flex-col gap-1.5 text-sm font-semibold text-gray-600 ${full ? 'col-span-2' : ''}`}
            >
              {label}
              <input
                type={type}
                placeholder={placeholder}
                value={campos[key]}
                onChange={(e) => setCampos({ ...campos, [key]: e.target.value })}
                className="font-normal px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a3d62]/30"
              />
            </label>
          ))}

          <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-600">
            Fornecedor
            <select
              value={campos.id_fornecedor}
              onChange={(e) => setCampos({ ...campos, id_fornecedor: e.target.value })}
              className="font-normal px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a3d62]/30 bg-white"
            >
              <option value="">Selecione um fornecedor...</option>
              {fornecedores.map((f) => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-600">
            Conta Financeira
            <select
              value={campos.conta_financeira}
              onChange={(e) => setCampos({ ...campos, conta_financeira: e.target.value })}
              className="font-normal px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a3d62]/30 bg-white"
            >
              <option value="">Selecione uma conta...</option>
              {contasFinanceiras.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Step 3 */}
      <section className="card">
        <button
          className="btn-primary"
          onClick={enviar}
          disabled={status.type === 'loading'}
        >
          {status.type === 'loading' ? 'Enviando...' : 'Enviar para Conta Azul'}
        </button>

        {status.type !== 'idle' && (
          <div className={`mt-3 px-4 py-3 rounded-lg text-sm ${STATUS_CLASSES[status.type as keyof typeof STATUS_CLASSES]}`}>
            {status.message}
          </div>
        )}
      </section>

      {/* Result */}
      {resultado && (
        <section className="card">
          <h2>Resultado</h2>
          <pre className="bg-gray-50 p-4 rounded-lg text-xs overflow-x-auto whitespace-pre-wrap border border-gray-200">
            {JSON.stringify(resultado, null, 2)}
          </pre>
        </section>
      )}
    </div>
  )
}
