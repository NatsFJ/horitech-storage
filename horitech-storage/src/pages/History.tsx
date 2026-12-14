import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRightLeft, Download } from 'lucide-react'
import type { Snapshot } from '../types'
import { date, day, money } from '../services/api'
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
  a.download = 'horitech.csv'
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
  const list = recent
    ? data.movements.slice(0, 4)
    : data.movements.filter(
        (m) =>
          (!id || m.product === Number(id)) &&
          (!from || day(m.created) >= from) &&
          (!to || day(m.created) <= to),
      )
  const totals = new Map<number, number>()
  for (const m of list)
    totals.set(m.product, (totals.get(m.product) || 0) + Math.abs(m.delta))
  const rank = [...totals]
    .sort((a, b) => b[1] - a[1])
    .map(([key, n]) => [products.get(key)!.code, products.get(key)!.name, n])
  const critical = data.products
    .filter((p) => p.active && p.stock <= p.minimum)
    .map((p) => [p.code, p.name, p.stock, p.minimum])
  const rows = list.map((m) => [
    date(m.created),
    m.delta > 0 ? 'Entrada' : 'Saída',
    (m.product_name ?? products.get(m.product)!.name) +
      ' (' +
      (m.product_code ?? products.get(m.product)!.code) +
      ')',
    m.delta,
    m.login,
    m.reason,
  ])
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
              onClick={() =>
                csv([
                  headers,
                  ...rows,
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
              }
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
      {!rows.length && <p>Nenhuma movimentação registrada.</p>}
    </section>
  )
}
