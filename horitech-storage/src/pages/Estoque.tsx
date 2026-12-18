import { Pager } from '../components/Pager'
import { useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { ChevronRight, CheckSquare, Square } from 'lucide-react'
import type { Snapshot, Product, Open } from '../types'
export default function Estoque({
  data,
  p,
  select,
  open,
  admin,
  central,
}: {
  data: Snapshot
  p?: Product
  select: (id: number) => void
  open: Open
  admin: boolean
  central: boolean
}) {
  const [params, set] = useSearchParams()
  const filter = params.get('filtro') || 'todos'
  const [category, change] = useState('')
  const [term, search] = useState('')
  const [offset, jump] = useState({ key: '', page: 0 })
  const key = JSON.stringify([term, category, filter])
  const list = data.products.filter(
    (x) =>
      (filter === 'inativos' ? !x.active : x.active) &&
      (!category || category === x.category) &&
      (filter !== 'baixo' || x.stock <= x.minimum) &&
      (filter !== 'parado' || !x.moved) &&
      [x.name, x.code, x.maker, x.location, x.gauge, x.machines, x.description]
        .join(' ')
        .toLowerCase()
        .includes(term.toLowerCase()),
  )
  const page =
    offset.key === key
      ? Math.min(offset.page, Math.max(0, Math.ceil(list.length / 50) - 1))
      : 0
  return (
    <section className="panel">
      <div className="row tabs">
        {Object.entries({
          todos: 'Estoque',
          baixo: 'Estoque baixo',
          parado: 'Sem movimentação',
          ...(!central ? { inativos: 'Inativos' } : {}),
        }).map(([key, label]) => (
          <button
            key={key}
            className={filter === key ? 'chosen' : ''}
            onClick={() => set({ filtro: key, produto: '0' })}
          >
            {label}
          </button>
        ))}
        <select
          aria-label="Categoria"
          value={category}
          onChange={(e) => change(e.target.value)}
        >
          <option value="">Todas as categorias</option>
          {[...new Set(data.products.map((x) => x.category))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        {admin && (
          <button onClick={() => open('Novo produto')}>+ Produto</button>
        )}
      </div>
      {!central && (
        <input
          placeholder="Filtrar por nome, código, fabricante, galga, máquina ou localização"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
      )}
      <div
        className="overflow-auto"
        style={{ maxHeight: central ? 286 : '65vh' }}
      >
        <table className="inventory">
          <thead>
            <tr>
              {[
                '',
                'Código',
                'Descrição',
                'Categoria',
                'Localização',
                'Estoque',
                'Mínimo',
                'Status',
                '',
              ].map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.slice(page * 50, page * 50 + 50).map((x) => (
              <tr
                key={x.id}
                className={p?.id === x.id ? 'selected' : ''}
                onClick={() => select(x.id)}
              >
                <td>
                  {p?.id === x.id ? (
                    <CheckSquare className="orange" />
                  ) : (
                    <Square />
                  )}
                </td>
                <td>
                  <button className="code">{x.code}</button>
                </td>
                <td>{x.name}</td>
                <td>{x.category}</td>
                <td>{x.location || '—'}</td>
                <td>
                  <b>{x.stock} un</b>
                </td>
                <td>{x.minimum} un</td>
                <td>
                  {!x.active ? (
                    'Inativo'
                  ) : x.stock <= x.minimum ? (
                    <span className="red">● Crítico</span>
                  ) : (
                    <span className="green">● Normal</span>
                  )}
                </td>
                <td>
                  <ChevronRight />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!list.length && (
        <p>
          {data.products.length
            ? 'Nenhum produto neste filtro.'
            : admin
              ? 'Cadastre a primeira peça em + Produto.'
              : 'Aguardando cadastro de peças.'}
        </p>
      )}
      <Pager
        page={page}
        back={() => jump({ key, page: page - 1 })}
        more={
          list.length > (page + 1) * 50
            ? () => jump({ key, page: page + 1 })
            : undefined
        }
      />{' '}
    </section>
  )
}
