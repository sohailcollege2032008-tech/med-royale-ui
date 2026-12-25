import { test, expect } from '@playwright/test'

async function stubExternalNetwork(page) {
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost') || url.startsWith('data:')) {
      return route.continue()
    }
    if (url.endsWith('.js')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: 'window.MathJax={typesetPromise:async()=>{},typesetClear:()=>{},startup:{promise:Promise.resolve()}};',
      })
    }
    return route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  })
}

test.describe('Core Interactive UI Journeys', () => {
  test('Player joins room and answers a live question', async ({ page }) => {
    await stubExternalNetwork(page)
    await page.goto('/player/join?clean=1&role=player&gameStatus=playing')
    await page.waitForTimeout(500)

    const input = page.locator('input').first()
    await input.fill('ROOM62')
    await page.locator('button[type="submit"]').click()

    await page.waitForURL('**/player/game/ROOM62', { timeout: 10_000 })
    await page.waitForTimeout(600)

    const choice = page.getByText('Right coronary artery (RCA)', { exact: false }).first()
    await expect(choice).toBeVisible()
    await choice.click()
    await page.waitForTimeout(500)

    const body = await page.locator('body').innerText()
    expect(body).not.toContain('حصل خطأ غير متوقع')
  })

  test('Player cannot access owner dashboard (role guard)', async ({ page }) => {
    await stubExternalNetwork(page)
    await page.goto('/owner/dashboard?clean=1&role=player')
    await page.waitForURL('**/not-authorized', { timeout: 10_000 })
    const body = await page.locator('body').innerText()
    expect(body.trim().length).toBeGreaterThan(5)
  })

  test('Theme toggle switches between light and dark mode', async ({ page }) => {
    await stubExternalNetwork(page)
    await page.goto('/?clean=1&role=guest')
    await page.waitForTimeout(500)

    const before = await page.evaluate(() => document.documentElement.getAttribute('data-theme') || 'light')
    const toggle = page.locator('button[aria-label*="theme" i], button[title*="theme" i], button[title*="الوضع" i]').first()
    if (await toggle.count()) {
      await toggle.click()
      await page.waitForTimeout(200)
      const after = await page.evaluate(() => document.documentElement.getAttribute('data-theme') || 'light')
      expect(after).not.toBe(before)
    }
  })

  test('Sandbox Dock opens and switches roles interactively', async ({ page }) => {
    await stubExternalNetwork(page)
    await page.goto('/player/dashboard?role=player')
    await page.waitForTimeout(500)

    const dockBtn = page.getByTestId('sandbox-dock').locator('button').first()
    await expect(dockBtn).toBeVisible()
    await dockBtn.click()

    await expect(page.getByText('MED ROYALE · UI SANDBOX')).toBeVisible()
    await page.getByRole('button', { name: 'owner', exact: true }).click()
    await page.getByRole('button', { name: 'Owner Analytics', exact: true }).click()

    await page.waitForURL('**/owner/analytics', { timeout: 10_000 })
    await page.waitForTimeout(500)
    await expect(page.locator('body')).toContainText('تحليلات الموقع')
  })
})
