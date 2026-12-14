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
  return (
    <section className="panel">
      <div className="row">
        <h2>Solicitações</h2>
        <button className="primary" onClick={() => open('Solicitar peça')}>
          Solicitar peça
        </button>
      </div>
      {!data.requests.length && <p>Nenhuma solicitação registrada.</p>}
      {data.requests.map((r) => {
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
    </section>
  )
}
