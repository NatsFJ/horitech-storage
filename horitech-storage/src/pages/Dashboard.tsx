import Backup from '../components/Backup'
import { Link, useSearchParams } from 'react-router-dom'
import { TriangleAlert, Inbox, ChevronRight } from 'lucide-react'
import type { Snapshot, Open } from '../types'
import { money } from '../services/api'
import History from './History'
import Estoque from './Estoque'
import Sidebar from '../components/Sidebar'
export default function Dashboard({
  data,
  admin,
  open,
  pending,
  central,
}: {
  data: Snapshot
  admin: boolean
  open: Open
  pending: number
  central: boolean
}) {
  const [params, set] = useSearchParams()
  const active = data.products.filter((p) => p.active)
  const low = active.filter((p) => p.stock <= p.minimum).length
  const health = active.length ? Math.round(100 * (1 - low / active.length)) : 0
  const selected = params.get('produto')
  const p = selected
    ? data.products.find((p) => p.id === Number(selected))
    : params.get('filtro') === 'baixo'
      ? active.find((x) => x.stock <= x.minimum)
      : active[0]
  function select(id: number) {
    const next = new URLSearchParams(params)
    next.set('produto', String(id))
    set(next)
  }
  return (
    <div
      className={
        'workspace ' + (p ? 'detail' : '') + (selected ? ' explicit' : '')
      }
    >
      <div className="stack min-w-0">
        <div className="heading">
          <h1>{central ? 'Central de operações' : 'Estoque'}</h1>
          <span>
            Controle, movimentação e disponibilidade de peças da manufatura.
          </span>
        </div>
        {central && (
          <div className="metrics">
            <section className="panel health">
              <div>
                <h2>Saúde do estoque</h2>
                <div className="flex gap-4 items-center">
                  <i
                    style={{
                      background:
                        'conic-gradient(#ff963e ' + health + '%,#363637 0)',
                    }}
                  />
                  <div>
                    <strong>{active.length ? health + '%' : '—'}</strong>
                    <br />
                    Dentro do ideal
                  </div>
                </div>
              </div>
              <div>
                {[
                  ['Produtos ativos', active.length],
                  ['Itens em estoque', active.reduce((n, x) => n + x.stock, 0)],
                  ['Valor do estoque', money(data.value)],
                ].map(([label, v]) => (
                  <div key={label} className="row">
                    {label}
                    <b>{v}</b>
                  </div>
                ))}
              </div>
            </section>
            <Link className="panel" to="/estoque?filtro=baixo">
              <TriangleAlert className="orange" />
              <div>
                <h2>Estoque crítico</h2>
                {low} no mínimo ou abaixo
              </div>
              <ChevronRight />
            </Link>
            <Link className="panel" to="/solicitacoes">
              <Inbox />
              <div>
                <h2>Solicitações</h2>
                {pending} pendentes
              </div>
              <ChevronRight />
            </Link>
          </div>
        )}
        <Estoque {...{ data, p, select, open, admin, central }} />
        {central && <History data={data} recent />}
        {central && admin && <Backup />}
      </div>
      {p && <Sidebar {...{ p, admin, open }} close={() => select(0)} />}
    </div>
  )
}
