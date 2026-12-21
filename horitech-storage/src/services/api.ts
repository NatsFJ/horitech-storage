import { QueryClient } from '@tanstack/react-query'
export const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, networkMode: 'always' },
    mutations: { retry: false, networkMode: 'always' },
  },
})
export async function api<T>(
  path: string,
  body?: unknown,
  method = body ? 'POST' : 'GET',
): Promise<T> {
  const res = await fetch('/api/' + path, {
    signal: AbortSignal.timeout(45000),
    method,
    headers: { 'Content-Type': 'application/json', 'X-Horitech': '1' },
    body: JSON.stringify(body),
  }).catch(() => {
    throw Error(
      method === 'GET'
        ? 'Servidor indisponível. Verifique a rede.'
        : 'Sem confirmação do servidor. Confira os registros antes de repetir.',
    )
  })
  if (res.status === 401 && path !== 'login') {
    client.removeQueries({ queryKey: ['snapshot'] })
    client.setQueryData(['me'], null)
    if (path === 'me') return null as T
  }
  const data = await res.json().catch(() => {
    throw Error('API indisponível')
  })
  if (!res.ok) throw Error(data.error || 'Falha na operação.')
  return data
}
export const money = (v: string) =>
  Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const day = (iso: string) =>
  new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
export const date = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  })
