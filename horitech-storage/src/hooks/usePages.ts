import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
type Result<T> = { items: T[]; next: number | null; rank: string[][] }
export function usePages<T>(url: string, enabled = true) {
  const [cursor, set] = useState({ url, ids: [] as number[] })
  const ids = cursor.url === url ? cursor.ids : []
  const before = ids.at(-1)
  const result = useQuery({
    queryKey: ['snapshot', url, before],
    enabled,
    queryFn: () => api<Result<T>>(url + (before ? '&before=' + before : '')),
    refetchInterval: 30000,
  })
  const next = result.data?.next
  const pager = {
    page: ids.length,
    back: () => set({ url, ids: ids.slice(0, -1) }),
    more: next ? () => set({ url, ids: [...ids, next] }) : undefined,
  }
  return { ...result, pager }
}
