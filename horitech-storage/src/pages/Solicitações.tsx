import { Pager } from '../components/Pager'
import { usePages } from '../hooks/usePages'
import type { Order } from '../types'
import { date } from '../services/api'
import type { Snapshot, Open } from '../types'
export default function Requests({
  data,
  open,
  admin,
}: {
  data: Snapshot
  open: Open
  admin: boolean
}) {
  const result = usePages<Order>('requests?')
  const requests = result.data?.items || []
  return (
    <section className="panel">
      <div className="row">
        <h2>Solicitações</h2>
        <button className="primary" onClick={() => open('Solicitar peça')}>
          Solicitar peça
        </button>
      </div>
      {result.isError && <p>Erro ao buscar solicitações.</p>}{' '}
      {!result.isPending && !result.isError && !requests.length && (
        <p>Nenhuma solicitação registrada.</p>
      )}
      {requests.map((r) => {
        const p = data.products.find((x) => x.id === r.product)
        return (
          <div className="row line" key={r.id}>
            <span>
              #{r.id} • {date(r.created)}
              <br />
              {r.requester} via {r.login}
            </span>
            <b>
              {p?.code} • {p?.name} × {r.quantity}
            </b>
            <code>{r.status}</code>
            {admin && r.status === 'pendente' && (
              <>
                <button onClick={() => open('Atender', p, r)}>Atender</button>
                <button onClick={() => open('Cancelar', p, r)}>Cancelar</button>
              </>
            )}
          </div>
        )
      })}
      <Pager {...result.pager} />
    </section>
  )
}
