import {
  QueryClientProvider,
  useMutation,
  useQuery,
} from '@tanstack/react-query'
import { api, client } from './services/api'
import type { User, Snapshot } from './types'
import MainLayout from './layouts/MainLayout'
function Gate() {
  const me = useQuery({
    queryKey: ['me'],
    queryFn: () => api<User | null>('me'),
  })
  const stock = useQuery({
    queryKey: ['snapshot'],
    queryFn: () => api<Snapshot>('snapshot'),
    enabled: !!me.data,
    refetchInterval: 30000,
  })
  const login = useMutation({
    mutationFn: (data: FormData) =>
      api<User>('login', Object.fromEntries(data)),
    onSuccess: (user) => {
      client.setQueryData(['me'], user)
    },
  })
  if (me.isPending) return <p>Conectando…</p>
  if (me.isError)
    return <button onClick={() => me.refetch()}>Reconectar à API</button>
  if (!me.data)
    return (
      <main className="grid min-h-screen place-items-center">
        <form
          className="panel login"
          onSubmit={(e) => {
            e.preventDefault()
            login.mutate(new FormData(e.currentTarget))
          }}
        >
          <img src="/favicon.svg" width="88" />
          <h1>Horitech Storage</h1>
          <label>
            Usuário
            <input required name="login" autoComplete="username" />
          </label>
          <label>
            Senha
            <input
              required
              name="password"
              type="password"
              autoComplete="current-password"
            />
          </label>
          <p role="alert">{login.error?.message}</p>
          <button className="primary" disabled={login.isPending}>
            Entrar
          </button>
        </form>
      </main>
    )
  if (!stock.data)
    return stock.isError ? (
      <button onClick={() => stock.refetch()}>
        Tentar carregar estoque novamente
      </button>
    ) : (
      <p>Carregando estoque…</p>
    )
  return (
    <>
      <MainLayout data={stock.data} user={me.data} />
      {stock.isError && <p role="alert">Dados desatualizados. Reconectando…</p>}
    </>
  )
}
export default function App() {
  return (
    <QueryClientProvider client={client}>
      <Gate />
    </QueryClientProvider>
  )
}
