import { useState } from 'react'
import { Routes, Route, NavLink, Navigate, useNavigate } from 'react-router-dom'
import {
  Layers,
  Box,
  ArrowRightLeft,
  ClipboardList,
  ChartColumn,
  LogOut,
  Search,
  Plus,
  Minus,
  FileClock,
  Bell,
} from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import type { User, Snapshot, Open, Product, Order, Action } from '../types'
import { api, client } from '../services/api'
import { useSearch } from '../hooks/useSearch'
import Operation from '../features/Operation'
import Dashboard from '../pages/Dashboard'
import History from '../pages/History'
import Requests from '../pages/Solicitações'
const nav = [
  ['dashboard', 'Operações', Layers],
  ['estoque', 'Estoque', Box],
  ['movimentacoes', 'Movimentações', ArrowRightLeft],
  ['solicitacoes', 'Solicitações', ClipboardList],
  ['relatorios', 'Relatórios', ChartColumn],
] as const
export default function MainLayout({
  data,
  user,
}: {
  data: Snapshot
  user: User
}) {
  const admin = user.role === 'admin'
  const [modal, set] = useState<{
    action: Action
    product?: Product
    order?: Order
  }>()
  const open: Open = (action, product, order) => set({ action, product, order })
  const [q, query] = useState('')
  const [focused, focus] = useState(false)
  const ref = useSearch()
  const navigate = useNavigate()
  const logout = useMutation({
    mutationFn: () => api('logout', {}),
    onSuccess: () => {
      client.clear()
      window.location.replace('/dashboard')
    },
  })
  const pending = data.requests.filter((r) => r.status === 'pendente').length
  const match = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase())
  const actions: Action[] = ['Entrada', 'Saída', 'Solicitar peça']
  if (admin) actions.push('Novo produto')
  const results = [
    ...actions.filter(match).map((a) => ({ label: a, run: () => open(a) })),
    ...nav
      .filter((n) => match(n[1]))
      .map((n) => ({ label: n[1], run: () => navigate('/' + n[0]) })),
    ...data.products
      .filter(
        (p) =>
          p.active &&
          match(
            [
              p.name,
              p.code,
              p.category,
              p.maker,
              p.location,
              p.gauge,
              p.description,
              p.machines,
            ].join(' '),
          ),
      )
      .map((p) => ({
        label: p.code + ' • ' + p.name,
        run: () => navigate('/estoque?produto=' + p.id),
      })),
  ]
  function choose(i: number) {
    results[i]?.run()
    focus(false)
    query('')
    ref.current?.blur()
  }
  return (
    <>
      <header>
        <NavLink className="brand" to="/dashboard">
          <img alt="Horitec" width="52" src="/favicon.svg" />
          <strong>
            HORITECH<small>STORAGE</small>
          </strong>
        </NavLink>
        <nav>
          {nav.map(([url, label, Icon]) => (
            <NavLink key={url} to={'/' + url}>
              <Icon />
              {label}
              {url === 'solicitacoes' && pending > 0 && <em>{pending}</em>}
            </NavLink>
          ))}
        </nav>
        <button
          aria-label="Alertas de estoque"
          onClick={() => navigate('/estoque?filtro=baixo')}
        >
          <Bell />{' '}
          {data.products.some((x) => x.active && x.stock <= x.minimum) && <i />}
        </button>
        <button title={user.login + ' • Sair'} onClick={() => logout.mutate()}>
          {user.login.slice(0, 2).toUpperCase()}
          <LogOut />
        </button>
      </header>
      {logout.isError && <p role="alert">Falha ao sair. Tente novamente.</p>}
      <main className="shell">
        <div
          className="tools"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) focus(false)
          }}
        >
          <div className="search">
            <Search />
            <input
              ref={ref}
              placeholder="Buscar peça ou ação…"
              value={q}
              onFocus={() => focus(true)}
              onChange={(e) => {
                query(e.target.value)
                focus(true)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') e.currentTarget.blur()
                if (e.key === 'Enter') choose(0)
              }}
            />
            <kbd>Ctrl K</kbd>
            {focused && (
              <div className="results">
                {results.slice(0, 50).map((r, i) => (
                  <button key={i} onClick={() => choose(i)}>
                    {r.label}
                  </button>
                ))}
                {!results.length && <p>Nenhum resultado</p>}
              </div>
            )}
          </div>
          <button onClick={() => open('Entrada')}>
            <Plus />
            Nova entrada
          </button>
          <button onClick={() => open('Saída')}>
            <Minus />
            Nova saída
          </button>
          <button onClick={() => open('Solicitar peça')}>
            <FileClock />
            Solicitar peça
          </button>
        </div>
        <Routes>
          {['dashboard', 'estoque'].map((path) => (
            <Route
              key={path}
              path={'/' + path}
              element={
                <Dashboard
                  key={path}
                  {...{ data, admin, open, pending }}
                  central={path === 'dashboard'}
                />
              }
            />
          ))}
          <Route path="/movimentacoes" element={<History data={data} />} />
          <Route
            path="/relatorios"
            element={<History key="report" data={data} report />}
          />
          <Route
            path="/solicitacoes"
            element={<Requests {...{ data, admin, open }} />}
          />
          <Route path="*" element={<Navigate replace to="/dashboard" />} />
        </Routes>
      </main>
      {modal && (
        <Operation
          {...modal}
          products={data.products}
          close={() => set(undefined)}
        />
      )}
    </>
  )
}
