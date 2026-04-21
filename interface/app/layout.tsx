import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = {
  title: 'Conta Azul — Rateio',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-gray-50 text-gray-900 min-h-screen">
        <div className="max-w-3xl mx-auto px-4 py-10">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-2xl font-bold text-[#0a3d62]">
              Conta Azul — Inserir Rateio
            </h1>
            <Link href="/auth" className="text-sm text-gray-400 hover:text-[#0a3d62] underline">
              Reautenticar
            </Link>
          </div>
          {children}
        </div>
      </body>
    </html>
  )
}
