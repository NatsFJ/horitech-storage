import { useMutation } from '@tanstack/react-query'
import { useRef, useEffect } from 'react'
import { X } from 'lucide-react'
import { api, client } from '../services/api'
import type { Action, Product, Order } from '../types'
import { compress } from '../services/photo'
const fields = {
  code: 'Código',
  name: 'Nome',
  category: 'Categoria',
  maker: 'Fabricante',
  machines: 'Compatibilidade',
  gauge: 'Galga',
  location: 'Localização',
  price: 'Preço unitário (R$)',
  minimum: 'Estoque mínimo',
  photo: 'Foto (URL HTTPS)',
  description: 'Descrição',
}
export default function Operation({
  action: a,
  product: p,
  order,
  products,
  close,
}: {
  action: Action
  product?: Product
  order?: Order
  products: Product[]
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  const edit = a === 'Novo produto' || a === 'Editar'
  const request = a === 'Solicitar peça'
  const mutation = useMutation({
    mutationFn: async (f: FormData) => {
      const values = Object.fromEntries(f)
      if (edit) {
        const { file, removeUpload, ...product } = values
        const upload =
          file instanceof File && file.size ? await compress(file) : undefined
        return api(
          p ? 'products/' + p.id : 'products',
          {
            ...product,
            upload,
            removeUpload: !!removeUpload,
            minimum: Number(values.minimum),
          },
          p ? 'PUT' : 'POST',
        )
      }
      if (a === 'Ajustar estoque' && p)
        return api('adjustments', {
          product: p.id,
          expected: p.stock,
          counted: Number(values.counted),
          reason: values.reason,
        })
      if (a === 'Desativar') return api('products/' + p?.id, {}, 'DELETE')
      if (order)
        return api(
          'requests/' + order.id,
          { status: a === 'Atender' ? 'atendida' : 'cancelada' },
          'PATCH',
        )
      const product = Number(values.product),
        quantity = Number(values.quantity)
      return request
        ? api('requests', { product, quantity, requester: values.requester })
        : api('movements', {
            product,
            delta: quantity * (a === 'Saída' ? -1 : 1),
            reason: values.reason,
          })
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['snapshot'] })
      close()
    },
  })
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        if (!mutation.isPending) close()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          mutation.mutate(new FormData(e.currentTarget))
        }}
      >
        <div className="row">
          <h2>{a}</h2>
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={close}
            aria-label="Fechar"
          >
            <X />
          </button>
        </div>
        {edit ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {Object.entries(fields).map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  name={key}
                  defaultValue={
                    p?.[key as keyof typeof fields] ??
                    (['price', 'minimum'].includes(key) ? 0 : '')
                  }
                  required={[
                    'name',
                    'code',
                    'category',
                    'price',
                    'minimum',
                  ].includes(key)}
                  type={
                    key === 'photo'
                      ? 'url'
                      : ['price', 'minimum'].includes(key)
                        ? 'number'
                        : 'text'
                  }
                  min="0"
                  step={key === 'price' ? '.01' : '1'}
                  pattern={key === 'photo' ? 'https://.*' : undefined}
                />
              </label>
            ))}
            <label className="sm:col-span-2">
              Ou envie uma foto (substitui o link, até 15 MB)
              <input
                type="file"
                name="file"
                accept="image/png,image/jpeg,image/webp"
              />
            </label>
            {p?.version && (
              <label>
                <input
                  style={{ width: 'auto' }}
                  type="checkbox"
                  name="removeUpload"
                />{' '}
                Remover foto salva
              </label>
            )}
          </div>
        ) : order ? (
          <p>
            {order.quantity} un • {p?.name} para {order.requester}.{' '}
            {a === 'Atender' && 'O saldo será reduzido.'}
          </p>
        ) : a === 'Ajustar estoque' ? (
          <>
            <p>
              {p?.name} • Saldo atual de {p?.stock} un
            </p>
            <label>
              Contagem física
              <input required type="number" min="0" name="counted" />
            </label>
            <label>
              Motivo
              <input required name="reason" />
            </label>
          </>
        ) : a === 'Desativar' ? (
          <p>Desativar {p?.name}? O histórico será preservado.</p>
        ) : (
          <>
            <label>
              Peça
              <select required name="product" defaultValue={p?.id ?? ''}>
                <option value="">Selecione uma peça</option>
                {products
                  .filter((x) => x.active)
                  .map((x) => (
                    <option value={x.id} key={x.id}>
                      {x.code} • {x.name} ({x.stock} un)
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Quantidade
              <input required type="number" min="1" name="quantity" />
            </label>
            <label>
              {request ? 'Solicitante' : 'Motivo'}
              <input required name={request ? 'requester' : 'reason'} />
            </label>
          </>
        )}
        <p role="alert">{mutation.error?.message}</p>
        <button className="primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Salvando…' : 'Confirmar'}
        </button>
      </form>
    </dialog>
  )
}
