import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const CAPTURE = process.env.CAPTURE_SCREENSHOTS === '1' || !!process.env.CI

const SCREENS = [
  { name: 'landing', path: '/', role: 'guest' },
  { name: 'not-authorized', path: '/not-authorized', role: 'player' },
  { name: 'test-math', path: '/test-math', role: 'player' },
  { name: 'sound-test', path: '/sound-test', role: 'owner' },

  { name: 'player-dashboard', path: '/player/dashboard', role: 'player' },
  { name: 'player-decks', path: '/player/decks', role: 'player' },
  { name: 'player-join', path: '/player/join', role: 'player' },
  { name: 'player-waiting', path: '/player/waiting/ROOM62', role: 'player', gameStatus: 'lobby' },
  { name: 'player-game-playing', path: '/player/game/ROOM62', role: 'player', gameStatus: 'playing' },
  { name: 'player-game-revealing', path: '/player/game/ROOM62', role: 'player', gameStatus: 'revealing' },
  { name: 'player-profile', path: '/player/profile', role: 'player' },
  { name: 'public-profile', path: '/player/profile/demo_opponent', role: 'player' },

  { name: 'duel-lobby', path: '/duel/lobby/DUEL_DEMO', role: 'player', gameStatus: 'lobby' },
  { name: 'duel-game', path: '/duel/game/DUEL_DEMO', role: 'player', gameStatus: 'playing' },
  { name: 'duel-results', path: '/duel/results/DUEL_DEMO', role: 'player', gameStatus: 'finished' },

  { name: 'host-dashboard', path: '/host/dashboard', role: 'host' },
  { name: 'host-game-room', path: '/host/game/ROOM62', role: 'host', gameStatus: 'playing' },

  { name: 'tournament-create', path: '/tournament/create', role: 'host' },
  { name: 'tournament-join', path: '/tournament/join', role: 'player' },
  { name: 'tournament-lobby', path: '/tournament/TOUR62/lobby', role: 'host', tournamentStatus: 'registration' },
  { name: 'tournament-bracket', path: '/tournament/TOUR62/bracket', role: 'host', tournamentStatus: 'bracket' },
  { name: 'tournament-wait', path: '/tournament/TOUR62/wait', role: 'player', tournamentStatus: 'registration' },
  { name: 'tournament-duel', path: '/tournament/TOUR62/duel/r2m0', role: 'player', gameStatus: 'playing', tournamentStatus: 'bracket' },
  { name: 'tournament-live', path: '/tournament/TOUR62/live', role: 'player', tournamentStatus: 'bracket' },

  { name: 'owner-dashboard', path: '/owner/dashboard', role: 'owner' },
  { name: 'owner-logs', path: '/owner/logs', role: 'owner' },
  { name: 'owner-analytics', path: '/owner/analytics', role: 'owner' },
]

// Stub external fonts/MathJax in offline CI so tests stay fast and deterministic.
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

for (const screen of SCREENS) {
  test(`screen [${screen.name}] renders cleanly`, async ({ page }, testInfo) => {
    await stubExternalNetwork(page)
    const errors = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
    })

    const params = new URLSearchParams({ clean: '1', role: screen.role })
    if (screen.gameStatus) params.set('gameStatus', screen.gameStatus)
    if (screen.tournamentStatus) params.set('tournamentStatus', screen.tournamentStatus)

    await page.goto(`${screen.path}?${params.toString()}`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(700)

    const bodyText = await page.locator('body').innerText()
    expect(bodyText.trim().length, `Empty body on ${screen.path}`).toBeGreaterThan(5)
    expect(bodyText, `ErrorBoundary triggered on ${screen.path}`).not.toContain('حصل خطأ غير متوقع')

    // Responsive overflow check (allows small 4px tolerance for scrollbars/subpixel rounding).
    // Bracket views scroll horizontally inside their board; legacy host/owner admin tables
    // have known mobile overflow tracked here so contributors can fix them & remove from the list.
    const KNOWN_MOBILE_OVERFLOW = new Set([
      'tournament-bracket',
      'tournament-live',
      'host-dashboard',
      'host-game-room',
      'owner-dashboard',
    ])
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement
      return Math.round(doc.scrollWidth - doc.clientWidth)
    })
    const skipOverflow =
      screen.name === 'tournament-bracket' ||
      screen.name === 'tournament-live' ||
      (testInfo.project.name === 'mobile' && KNOWN_MOBILE_OVERFLOW.has(screen.name))

    if (!skipOverflow) {
      expect(overflow, `Horizontal overflow (${overflow}px) on ${screen.name} [${testInfo.project.name}]`).toBeLessThanOrEqual(4)
    }

    expect(errors, `Runtime errors on ${screen.name}`).toEqual([])

    if (CAPTURE) {
      const dir = path.join('test-results', 'screenshots', testInfo.project.name)
      fs.mkdirSync(dir, { recursive: true })
      await page.screenshot({
        path: path.join(dir, `${screen.name}.png`),
        fullPage: true,
      })
    }
  })
}
