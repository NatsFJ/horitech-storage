export interface User {
  login: string
  role: 'admin' | 'operator'
}
export interface Product {
  id: number
  code: string
  name: string
  description: string
  category: string
  maker: string
  machines: string
  gauge: string
  location: string
  photo: string
  version?: string | null
  stock: number
  price: string
  minimum: number
  active: boolean
  moved: boolean
}
export interface Movement {
  id: number
  product: number
  created: string
  login: string
  reason: string
  product_code: string | null
  product_name: string | null
  delta: number
}
export interface Order {
  id: number
  product: number
  created: string
  login: string
  requester: string
  quantity: number
  status: string
}
export interface Snapshot {
  products: Product[]
  movements: Movement[]
  pending: number
  value: string
}
export type Action =
  | 'Entrada'
  | 'Saída'
  | 'Solicitar peça'
  | 'Novo produto'
  | 'Ajustar estoque'
  | 'Editar'
  | 'Desativar'
  | 'Atender'
  | 'Cancelar'
export type Open = (action: Action, p?: Product, order?: Order) => void
