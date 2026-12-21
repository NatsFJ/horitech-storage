import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'

test('do cadastro com foto até a baixa, exportação e fim da sessão', async ({
  page,
}) => {
  const login = 'e2e-' + randomUUID()
  const password = randomUUID()
  execFileSync(
    process.execPath,
    [
      '--env-file-if-exists=server/.env',
      '--require',
      './server/database/use-test-db.js',
      'server/database/user.js',
      login,
      'admin',
    ],
    { input: password },
  )
  const click = (name: string) =>
    page.getByRole('button', { name, exact: true }).click()
  const field = (key: string) => page.locator('dialog [name=' + key + ']')
  const confirm = async () => {
    await click('Confirmar')
    await expect(page.locator('dialog')).toHaveCount(0)
  }
  const balance = page.locator('aside strong')
  const code = 'T-' + Date.now()
  await page.goto('/')
  await page.fill('[name=login]', login)
  await page.fill('[name=password]', password)
  await click('Entrar')
  await click('+ Produto')
  for (const [k, v] of Object.entries({
    name: 'Teste ' + code,
    code,
    category: 'Demo',
    price: '12.75',
    minimum: '10',
  }))
    await field(k).fill(v)
  await field('file').setInputFiles('public/machine.webp')
  await confirm()
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('Buscar peça ou ação…').fill(code)
  await page.keyboard.press('Enter')
  await expect(page.locator('aside code')).toHaveText(code)
  await page.waitForFunction(
    () =>
      document.querySelector<HTMLImageElement>('aside img')!.naturalWidth > 0,
  )
  await click('Entrada')
  await field('quantity').fill('12')
  await field('reason').fill('Conferência')
  await confirm()
  await expect(balance).toHaveText('12 un')
  await click('Solicitar peça')
  const option = page.locator('dialog option').filter({ hasText: code })
  await field('product').selectOption((await option.getAttribute('value'))!)
  await field('quantity').fill('4')
  await field('requester').fill(code)
  await confirm()
  await page.locator('nav a[href="/solicitacoes"]').click()
  const request = page.locator('.line').filter({ hasText: code })
  await request.getByText('Atender', { exact: true }).click()
  await confirm()
  await expect(request).toContainText('atendida')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('nav a[href="/dashboard"]').click()
  await page.getByRole('button', { name: code, exact: true }).click()
  await expect(balance).toHaveText('8 un')
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390)
  await click('Saída')
  await field('quantity').fill('9')
  await field('reason').fill('Conferência')
  await click('Confirmar')
  await expect(
    page.getByText('Saldo insuficiente', { exact: false }),
  ).toBeVisible()
  await click('Fechar')
  await click('Ajustar estoque')
  await field('counted').fill('0')
  await field('reason').fill('Contagem')
  await confirm()
  await expect(balance).toHaveText('0 un')
  await click('Desativar produto')
  await confirm()
  await page.locator('nav a[href="/relatorios"]').click()
  const download = page.waitForEvent('download')
  await click('CSV')
  expect(readFileSync(await (await download).path(), 'utf8')).toContain(code)
  await page.getByTitle(login + ' • Sair').click()
  await expect(page.locator('[name=password]')).toBeVisible()
  await expect(page.getByText(code)).toHaveCount(0)
  expect((await page.request.get('/api/me')).status()).toBe(401)
})
