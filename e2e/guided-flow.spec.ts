import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function openResults(page: Page): Promise<void> {
  await page.goto('/')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Ejecutar simulación' }).click()
  await expect(page.getByRole('heading', { name: 'Topología' })).toBeVisible()
}

test('guided run shows results', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'System Design Playground' })).toBeVisible()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByPlaceholder('Escribe tu hipótesis (opcional)').fill('La BD será el cuello')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Ejecutar simulación' }).click()
  await expect(page.getByRole('heading', { name: 'Topología' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Métricas' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Explorador de eventos' })).toBeVisible()
})

test('switches language live', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Idioma').selectOption('en')
  await expect(page.getByRole('button', { name: 'Next' })).toBeVisible()
  await expect(page.getByText('Saturation and queues')).toBeVisible()
})

test('compares two runs', async ({ page }) => {
  await openResults(page)
  await page.getByRole('button', { name: 'Atrás' }).click()
  await page.getByRole('button', { name: 'Ejecutar simulación' }).click()
  await expect(page.getByRole('heading', { name: 'Topología' })).toBeVisible()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await expect(page.getByText('Ejecución A')).toBeVisible()
  await expect(page.getByText('Ejecución B')).toBeVisible()
})

test('exports results as JSON', async ({ page }) => {
  await openResults(page)
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Descargar JSON' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^sdp-run-.*\.json$/)
})

test('has no critical accessibility violations', async ({ page }) => {
  await openResults(page)
  const results = await new AxeBuilder({ page }).analyze()
  const critical = results.violations.filter((violation) => violation.impact === 'critical')
  expect(critical).toEqual([])
})
