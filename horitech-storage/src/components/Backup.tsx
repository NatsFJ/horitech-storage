import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
type Status = {
  last?: number
  error?: string
  disk: { low: boolean; free: number }
  external?: boolean
  copied?: number
}
export default function Backup() {
  const { data, isError } = useQuery({
    queryKey: ['backup'],
    queryFn: () => api<Status>('backup'),
    refetchInterval: 60000,
  })
  if (isError) return <p role="alert">Monitor de backup indisponível.</p>
  if (!data) return null
  const stale = !data.last || Date.now() - data.last > 36 * 3600000
  return (
    <div className="panel p-3 text-sm">
      <strong>Backup local </strong>
      {data.last ? new Date(data.last).toLocaleString('pt-BR') : 'sem registro'}
      {' • '}
      {(data.disk.free / 1024).toFixed(1)} GiB livres no disco de backup
      {data.external && data.copied && (
        <> • Cópia externa em {new Date(data.copied).toLocaleString('pt-BR')}</>
      )}
      <div role="alert" className="red">
        {data.error && 'Falha no backup — ' + data.error + '. '}
        {stale && 'Sem backup confirmado nas últimas 36 h. '}
        {data.disk.low && 'Pouco espaço livre.'}
      </div>
    </div>
  )
}
