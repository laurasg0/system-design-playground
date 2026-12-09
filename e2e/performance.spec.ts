import { expect, test } from '@playwright/test'

test('the integrated product runs the maximum reference load within budget', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Siguiente' }).click()

  await page.getByLabel('Llegadas (req/s)').fill('1000')
  await page.getByLabel('Capacidad').nth(0).fill('10000')
  await page.getByLabel('Servidores').nth(0).fill('64')
  await page.getByLabel('Servicio medio (ms)').nth(0).fill('20')
  await page.getByLabel('Capacidad').nth(1).fill('10000')
  await page.getByLabel('Servidores').nth(1).fill('64')
  await page.getByLabel('Servicio medio (ms)').nth(1).fill('100')

  await page.getByRole('button', { name: 'Siguiente' }).click()
  const started = Date.now()
  await page.getByRole('button', { name: 'Ejecutar simulación' }).click()
  await expect(page.getByRole('heading', { name: 'Topología' })).toBeVisible({ timeout: 30_000 })
  const elapsed = Date.now() - started
  console.log(`[perf] máximo de referencia: ${elapsed} ms de extremo a extremo en la UI`)
  expect(elapsed).toBeLessThan(5000)
})
