import { Link } from 'react-router-dom'
import {
  Box,
  X,
  LogIn,
  LogOut,
  ArrowRightLeft,
  SlidersHorizontal,
  Pencil,
} from 'lucide-react'
import JsBarcode from 'jsbarcode'
import type { Open, Product } from '../types'
import { money } from '../services/api'
export default function Sidebar({
  p,
  admin,
  open,
  close,
}: {
  p: Product
  admin: boolean
  open: Open
  close: () => void
}) {
  const low = p.stock <= p.minimum
  return (
    <aside className="panel" key={p.id}>
      <button
        aria-label="Fechar painel"
        className="absolute right-2 top-2"
        onClick={close}
      >
        <X />
      </button>
      <div className="flex items-center gap-4 pr-6">
        {p.photo || p.version ? (
          <img
            width="90"
            referrerPolicy="no-referrer"
            alt={p.name}
            src={
              p.version
                ? '/api/products/' + p.id + '/photo?v=' + p.version
                : p.photo
            }
          />
        ) : (
          <Box size={62} />
        )}
        <div>
          <h2>{p.name}</h2>
          <code>{p.code}</code>
          <div className={low ? 'red' : 'green'}>
            ● {!p.active ? 'Inativo' : low ? 'Crítico' : 'Em estoque'} •{' '}
            {p.category}
          </div>
        </div>
      </div>
      <section className="panel balance">
        <div className="row">
          <div>
            Quantidade em estoque
            <br />
            <strong>{p.stock} un</strong>
          </div>
          <div>
            Mínimo
            <br />
            {p.minimum} un
          </div>
        </div>
        <progress
          value={p.stock}
          max={Math.max(p.minimum, p.stock, 1)}
          style={
            { '--bar': low ? '#ff795e' : '#50d47d' } as React.CSSProperties
          }
        />
        {p.stock} / {p.minimum} un
      </section>
      {Object.entries({
        Localização: p.location,
        Fabricante: p.maker,
        Compatibilidade: p.machines,
        Galga: p.gauge,
        'Preço unitário': money(p.price),
        Descrição: p.description,
      }).map(
        ([k, v]) =>
          v && (
            <div key={k} className="row line">
              {k}
              <b>{v}</b>
            </div>
          ),
      )}
      {p.active && (
        <div className="flex gap-3 my-4">
          <button className="primary flex-1" onClick={() => open('Entrada', p)}>
            <LogIn />
            Entrada
          </button>
          <button className="flex-1" onClick={() => open('Saída', p)}>
            <LogOut />
            Saída
          </button>
        </div>
      )}
      <Link to={'/movimentacoes?produto=' + p.id}>
        <ArrowRightLeft />
        Ver movimentações
      </Link>
      {admin && p.active && (
        <>
          <button onClick={() => open('Ajustar estoque', p)}>
            <SlidersHorizontal />
            Ajustar estoque
          </button>
          <button onClick={() => open('Editar', p)}>
            <Pencil />
            Editar informações
          </button>
          <button onClick={() => open('Desativar', p)}>
            Desativar produto
          </button>
        </>
      )}
      {/^[ -~]{1,32}$/.test(p.code) && (
        <svg
          className="barcode"
          ref={(el) => {
            if (el)
              JsBarcode(el, p.code, {
                format: 'CODE128',
                background: 'transparent',
                lineColor: 'white',
                height: 54,
              })
          }}
        />
      )}
    </aside>
  )
}
