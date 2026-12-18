export function Pager({
  page,
  back,
  more,
}: {
  page: number
  back: () => void
  more?: () => void
}) {
  if (!page && !more) return null
  return (
    <div className="row">
      <button disabled={!page} onClick={back}>
        Anterior
      </button>
      <span>Página {page + 1}</span>
      <button disabled={!more} onClick={more}>
        Próxima
      </button>
    </div>
  )
}
