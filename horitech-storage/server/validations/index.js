const { z } = require('zod')
const text = z.string().trim().max(500)
const required = text.min(1)
const count = z.int().min(0).max(2147483647)
const id = count.positive()
const product = z.strictObject({
  upload: z.base64().max(1600000).optional(),
  removeUpload: z.boolean().optional(),
  code: required.max(50).toUpperCase(),
  name: required.max(120),
  description: text,
  category: required.max(80),
  maker: text,
  machines: text,
  gauge: text,
  location: text,
  price: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/),
  minimum: count,
  photo: z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(2048)]),
})
const order = z.strictObject({ product: id, quantity: id, requester: required })
const move = z.strictObject({
  product: id,
  delta: z
    .int()
    .min(-2147483647)
    .max(2147483647)
    .refine((n) => n !== 0),
  reason: required,
})
module.exports = {
  adjust: z.strictObject({
    product: id,
    expected: count,
    counted: count,
    reason: required,
  }),
  product,
  order,
  move,
  id,
  decision: z.strictObject({ status: z.enum(['atendida', 'cancelada']) }),
}
