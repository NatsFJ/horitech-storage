import { test, expect } from '@playwright/test'
test('PWA orienta a reconexão sem guardar estoque', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Horitec Storage')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.reload()
  const paths = await page.evaluate(async () =>
    (await (await caches.open('horitech-rede-v1')).keys()).map(
      (r) => new URL(r.url).pathname,
    ),
  )
  expect(paths).toEqual(['/rede.html'])
  await context.setOffline(true)
  await page.goto('/estoque')
  await expect(page.getByText('HORITEC STORAGE')).toBeVisible()
  await expect(page.getByText('Servidor indisponível')).toBeVisible()
  await context.setOffline(false)
  await page.getByText('Tentar novamente').click()
  await expect(page.locator('#root')).toBeVisible()
})
