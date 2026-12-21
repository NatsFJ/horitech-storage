import { Pager } from '../components/Pager'
import { usePages } from '../hooks/usePages'
import type { Movement } from '../types'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRightLeft, Download } from 'lucide-react'
import type { Snapshot } from '../types'
import { date, api, money } from '../services/api'
function csv(rows: (string | number)[][]) {
  const blob = new Blob(
    [
      '\ufeff' +
        rows
          .map((row) =>
            row
              .map(
                (v) =>
                  '"' +
                  (typeof v === 'string' && /^\s*[=+@-]/.test(v) ? "'" : '') +
                  String(v).replaceAll('"', '""') +
                  '"',
              )
              .join(';'),
          )
          .join('\r\n'),
    ],
    { type: 'text/csv;charset=utf-8' },
  )
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'horitec.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export default function History({
  data,
  recent = false,
  report = false,
}: {
  data: Snapshot
  recent?: boolean
  report?: boolean
}) {
  const [params, setParams] = useSearchParams()
  const id = recent ? null : params.get('produto')
  const [from, start] = useState(''),
    [to, end] = useState('')
  const products = new Map(data.products.map((p) => [p.id, p]))
  const query = new URLSearchParams()
  if (id) query.set('product', id)
  if (from) query.set('from', from)
  if (to) query.set('to', to)
  const url = 'history?' + query
  const result = usePages<Movement>(url + (report ? '&rank=1' : ''), !recent)
  const list = recent ? data.movements : result.data?.items || []
  const rank = result.data?.rank || []
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const critical = data.products
    .filter((p) => p.active && p.stock <= p.minimum)
    .map((p) => [p.code, p.name, p.stock, p.minimum])
  const row = (m: Movement) => [
    date(m.created),
    m.delta > 0 ? 'Entrada' : 'Saída',
    (m.product_name ?? products.get(m.product)!.name) +
      ' (' +
      (m.product_code ?? products.get(m.product)!.code) +
      ')',
    m.delta,
    m.login,
    m.reason,
  ]
  const rows = list.map(row)
  const headers = [
    'Data e hora',
    'Operação',
    'Peça',
    'Quantidade',
    'Responsável',
    'Motivo',
  ]
  return (
    <section className="panel">
      <div className="row">
        <h2>
          <ArrowRightLeft />
          {recent
            ? 'Movimentações recentes'
            : report
              ? 'Relatórios'
              : 'Movimentações'}
        </h2>
        {recent ? (
          <Link to="/movimentacoes">Ver histórico →</Link>
        ) : (
          <>
            <label>
              De
              <input
                type="date"
                value={from}
                max={to}
                onChange={(e) => start(e.target.value)}
              />
            </label>
            <label>
              Até
              <input
                type="date"
                min={from}
                value={to}
                onChange={(e) => end(e.target.value)}
              />
            </label>
            {id && <button onClick={() => setParams({})}>Limpar peça ×</button>}
            <button
              disabled={busy || !result.data || result.isError}
              onClick={async () => {
                setBusy(true)
                setError(false)
                try {
                  const all: (string | number)[][] = []
                  let next: number | null = null
                  do {
                    const batch: { items: Movement[]; next: number | null } =
                      await api(url + (next ? '&before=' + next : ''))
                    all.push(...batch.items.map(row))
                    next = batch.next
                  } while (next)
                  csv([
                    headers,
                    ...all,
                    ...(report
                      ? [
                          [],
                          ['Valor atual (R$)', data.value],
                          ['Código', 'Nome', 'Volume'],
                          ...rank,
                          [],
                          ['Críticos', 'Nome', 'Saldo', 'Mínimo'],
                          ...critical,
                        ]
                      : []),
                  ])
                } catch {
                  setError(true)
                } finally {
                  setBusy(false)
                }
              }}
            >
              <Download />
              CSV
            </button>
          </>
        )}
      </div>
      {report && (
        <div className="grid gap-4 md:grid-cols-2 p-5">
          <div>
            <h2>Volume no período • un</h2>
            {rank.map((r) => (
              <p key={r[0]}>{r.join(' • ')}</p>
            ))}
          </div>
          <div>
            <h2>Estoque atual • {money(data.value)}</h2>
            <p>Críticos • saldo / mínimo</p>
            {critical.map((r) => (
              <p key={r[0]}>
                {r[0]} • {r[1]} • {r[2]} / {r[3]}
              </p>
            ))}
          </div>
        </div>
      )}
      <div className="overflow-auto">
        <table>
          <thead>
            <tr>
              {headers.slice(0, recent ? 5 : 6).map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={list[i].id}>
                {r.slice(0, recent ? 5 : 6).map((v, j) => (
                  <td
                    key={j}
                    className={j === 3 ? (Number(v) > 0 ? 'green' : 'red') : ''}
                  >
                    {j === 3 && Number(v) > 0 ? '+' : ''}
                    {v}
                    {j === 3 ? ' un' : ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!recent && <Pager {...result.pager} />}
      {error && <p role="alert">Falha ao exportar. Tente novamente.</p>}
      {!recent && result.isError && <p>Erro ao consultar o histórico.</p>}
      {(recent || result.isSuccess) && !rows.length && (
        <p>Nenhuma movimentação registrada.</p>
      )}
    </section>
  )
}
