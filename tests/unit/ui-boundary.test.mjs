import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..', '..')
const SRC = path.join(ROOT, 'src')

function walkFiles(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full))
    else if (/\.(js|jsx|mjs|ts|tsx|css)$/.test(entry.name)) out.push(full)
  }
  return out
}

test('No backend SDKs, secrets, or forbidden imports exist in src/', () => {
  const forbidden = [
    /from\s+['"]firebase\//,
    /from\s+['"]@supabase\//,
    /from\s+['"]@sentry\//,
    /sb_secret_/,
    /service_role/,
    /AIza[0-9A-Za-z_-]{35}/,
  ]
  for (const file of walkFiles(SRC)) {
    const content = fs.readFileSync(file, 'utf8')
    const rel = path.relative(ROOT, file)
    for (const pattern of forbidden) {
      assert.equal(
        pattern.test(content),
        false,
        `Forbidden pattern ${pattern} found in ${rel}`,
      )
    }
  }
})

test('Frontend service & repository contract files are intact', () => {
  const required = [
    'src/services/apiClient.js',
    'src/services/liveResource.js',
    'src/services/authService.js',
    'src/services/gameService.js',
    'src/services/tournamentService.js',
    'src/services/storageService.js',
    'src/services/analyticsService.js',
    'src/services/viewModels.js',
    'src/repositories/deckRepository.js',
    'src/repositories/ownerRepository.js',
    'src/repositories/profileRepository.js',
    'src/sandbox/mockData.js',
    'src/sandbox/mockEngine.js',
    'src/sandbox/SandboxDock.jsx',
  ]
  for (const rel of required) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing required file: ${rel}`)
  }
})

test('MockSandboxEngine serves core endpoints without errors', async () => {
  const { sandbox } = await import('../../src/sandbox/mockEngine.js')
  sandbox.reset()

  const me = await sandbox.request('/v1/me')
  assert.ok(me.profile?.id)

  const decks = await sandbox.request('/v1/decks')
  assert.ok(Array.isArray(decks.items) && decks.items.length >= 3)

  const room = await sandbox.request('/v1/games/ROOM62/snapshot')
  assert.equal(room.code, 'ROOM62')
  assert.ok(room.questions.questions.length > 0)

  const tournament = await sandbox.request('/v1/tournaments/TOUR62/snapshot')
  assert.equal(tournament.tournament.code, 'TOUR62')
  assert.ok(tournament.bracket_matches.length >= 4)
})
