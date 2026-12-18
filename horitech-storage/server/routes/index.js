const router = require('express').Router()
const c = require('../controllers')
const { admin } = require('../middlewares/auth')
router.get('/products/:id/photo', c.photo)
router.get('/products', c.products)
router.get('/snapshot', c.snapshot)
router.get(['/history', '/requests'], c.pages)
router.get('/backup', admin, (_, res) =>
  res.json(
    process.env.RENDER === 'true'
      ? { cloud: true }
      : require('../backup').monitor(),
  ),
)
router.post(
  '/products',
  admin,
  require('express').json({ limit: '2mb' }),
  c.save,
)
router.put(
  '/products/:id',
  admin,
  require('express').json({ limit: '2mb' }),
  c.save,
)
router.delete('/products/:id', admin, c.deactivate)
router.use(require('express').json({ limit: '16kb' }))
router.post('/adjustments', admin, c.adjust)
router.post('/movements', c.move)
router.post('/requests', c.order)
router.patch('/requests/:id', admin, c.resolve)
module.exports = router
