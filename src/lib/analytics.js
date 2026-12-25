// First-party product analytics (no third-party script, no cookies, no PII).
// Events go to our own backend (`POST /v1/analytics/events`) as an anonymous
// session/visitor UUID, an allowlisted event name, a route *template* (ids are
// replaced by `:id`, never query/hash), an optional duration and flat scalar props.
// Nothing is sent while signed out beyond an anonymous page/landing event, and
// the backend resolves the profile from the verified session — never from props.
const env = import.meta.env || {}

// Keep in sync with backend/medroyale/analytics.py EVENT_NAMES (tested).
export const ANALYTICS_EVENTS = [
  'session_start',
  'page_view',
  'page_leave',
  'app_ready',
  'connection_change',
  'js_error',
  'error_boundary',
  'api_error',
  'api_failed',
  'api_slow',
  'live_load_failed',
  'live_disconnect',
  'live_resubscribe',
  'auth_resolved',
  'auth_error',
  'login_clicked',
  'login_click_failed',
  'login_callback',
  'join_code_preview',
  'join_submit',
  'join_rejected',
  'answer_result',
  'duel_created',
  'duel_joined',
  'room_created',
  'tournament_created',
  'tournament_join_submit',
]

const EVENT_SET = new Set(ANALYTICS_EVENTS)
const SESSION_KEY = 'mr-analytics-session'
const VISITOR_KEY = 'mr-analytics-visitor'
const MAX_QUEUE = 200
const MAX_BATCH = 40
const FLUSH_MS = 6000
const MAX_PROPS = 12
const MAX_STRING = 160

const ROUTE_PATTERNS = [
  [/^\/$/, '/'],
  [/^\/auth\/callback$/, '/auth/callback'],
  [/^\/not-authorized$/, '/not-authorized'],
  [/^\/owner\/dashboard$/, '/owner/dashboard'],
  [/^\/owner\/logs$/, '/owner/logs'],
  [/^\/owner\/analytics$/, '/owner/analytics'],
  [/^\/host\/dashboard$/, '/host/dashboard'],
  [/^\/host\/game\/[^/]+$/, '/host/game/:roomId'],
  [/^\/player\/dashboard$/, '/player/dashboard'],
  [/^\/player\/join$/, '/player/join'],
  [/^\/player\/waiting\/[^/]+$/, '/player/waiting/:roomId'],
  [/^\/player\/game\/[^/]+$/, '/player/game/:roomId'],
  [/^\/player\/decks$/, '/player/decks'],
  [/^\/player\/profile$/, '/player/profile'],
  [/^\/player\/profile\/[^/]+$/, '/player/profile/:uid'],
  [/^\/duel\/lobby\/[^/]+$/, '/duel/lobby/:duelId'],
  [/^\/duel\/game\/[^/]+$/, '/duel/game/:duelId'],
  [/^\/duel\/results\/[^/]+$/, '/duel/results/:duelId'],
  [/^\/tournament\/join$/, '/tournament/join'],
  [/^\/tournament\/create$/, '/tournament/create'],
  [/^\/tournament\/[^/]+\/lobby$/, '/tournament/:tournamentId/lobby'],
  [/^\/tournament\/[^/]+\/bracket$/, '/tournament/:tournamentId/bracket'],
  [/^\/tournament\/[^/]+\/wait$/, '/tournament/:tournamentId/wait'],
  [/^\/tournament\/[^/]+\/duel\/[^/]+$/, '/tournament/:tournamentId/duel/:matchId'],
  [/^\/tournament\/[^/]+\/live$/, '/tournament/:tournamentId/live'],
]

const API_ROUTE_PATTERNS = [
  [/^\/v1\/me$/, '/v1/me'],
  [/^\/v1\/clock$/, '/v1/clock'],
  [/^\/v1\/history$/, '/v1/history'],
  [/^\/v1\/profiles\/[^/]+$/, '/v1/profiles/:id'],
  [/^\/v1\/profiles\/[^/]+\/history$/, '/v1/profiles/:id/history'],
  [/^\/v1\/decks$/, '/v1/decks'],
  [/^\/v1\/decks\/[^/]+$/, '/v1/decks/:id'],
  [/^\/v1\/decks\/[^/]+\/edit$/, '/v1/decks/:id/edit'],
  [/^\/v1\/notifications$/, '/v1/notifications'],
  [/^\/v1\/notifications\/[^/]+\/read$/, '/v1/notifications/:id/read'],
  [/^\/v1\/owner\/hosts$/, '/v1/owner/hosts'],
  [/^\/v1\/owner\/hosts\/resolve$/, '/v1/owner/hosts/resolve'],
  [/^\/v1\/owner\/logs$/, '/v1/owner/logs'],
  [/^\/v1\/owner\/games$/, '/v1/owner/games'],
  [/^\/v1\/owner\/analytics\/overview$/, '/v1/owner/analytics/overview'],
  [/^\/v1\/owner\/analytics\/sessions$/, '/v1/owner/analytics/sessions'],
  [/^\/v1\/owner\/analytics\/session\/[^/]+$/, '/v1/owner/analytics/session/:id'],
  [/^\/v1\/rooms$/, '/v1/rooms'],
  [/^\/v1\/rooms\/preview$/, '/v1/rooms/preview'],
  [/^\/v1\/rooms\/join$/, '/v1/rooms/join'],
  [/^\/v1\/rooms\/active$/, '/v1/rooms/active'],
  [/^\/v1\/games\/[^/]+\/([a-z-]+)$/, '/v1/games/:id/$1'],
  [/^\/v1\/duels$/, '/v1/duels'],
  [/^\/v1\/duels\/queue$/, '/v1/duels/queue'],
  [/^\/v1\/duels\/[^/]+\/join$/, '/v1/duels/:id/join'],
  [/^\/v1\/duels\/[^/]+\/(surrender|forfeit|cancel)$/, '/v1/duels/:id/$1'],
  [/^\/v1\/tournaments$/, '/v1/tournaments'],
  [/^\/v1\/tournaments\/join$/, '/v1/tournaments/join'],
  [/^\/v1\/tournaments\/[^/]+\/(registration|assignments|top-cut|schedule|break|round-now|announcement|launch|pause|resume|cancel|finish)$/, '/v1/tournaments/:id/$1'],
  [/^\/v1\/tournaments\/[^/]+\/matches\/[^/]+\/(start|finish)$/, '/v1/tournaments/:id/matches/:matchId/$1'],
  [/^\/v1\/tournaments\/[^/]+\/snapshot$/, '/v1/tournaments/:id/snapshot'],
  [/^\/v1\/storage\/uploads$/, '/v1/storage/uploads'],
  [/^\/v1\/storage\/uploads\/[^/]+\/complete$/, '/v1/storage/uploads/:id/complete'],
  [/^\/v1\/storage\/resolve$/, '/v1/storage/resolve'],
  [/^\/v1\/analytics\/events$/, '/v1/analytics/events'],
  [/^\/v1\/agent-links$/, '/v1/agent-links'],
  [/^\/v1\/agent-links\/[^/]+\/revoke$/, '/v1/agent-links/:id/revoke'],
]

export function routePattern(pathname) {
  const path = String(pathname || '/').split('?')[0].split('#')[0] || '/'
  for (const [pattern, template] of ROUTE_PATTERNS) if (pattern.test(path)) return template
  return '/other'
}

export function apiRouteTemplate(path) {
  const clean = String(path || '').split('?')[0].split('#')[0]
  for (const [pattern, template] of API_ROUTE_PATTERNS) {
    if (pattern.test(clean)) return clean.replace(pattern, template)
  }
  return clean.startsWith('/v1/') ? '/v1/other' : ''
}

function cleanText(value) {
  let out = ''
  for (const ch of value) {
    const code = ch.codePointAt(0)
    out += code < 32 || code === 127 ? ' ' : ch
  }
  return out.trim().slice(0, MAX_STRING)
}

export function sanitizeProps(props) {
  const out = {}
  if (!props || typeof props !== 'object' || Array.isArray(props)) return out
  let count = 0
  for (const [key, value] of Object.entries(props)) {
    if (count >= MAX_PROPS) break
    if (!/^[a-z][a-z0-9_]{0,24}$/.test(key)) continue
    if (value === null || typeof value === 'boolean') out[key] = value
    else if (typeof value === 'number') {
      if (!Number.isFinite(value) || Math.abs(value) > 1e12) continue
      out[key] = value
    } else if (typeof value === 'string') {
      out[key] = cleanText(value)
    } else continue
    count++
  }
  return out
}

function newId() {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  } catch { /* insecure context */ }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

let sessionId = null
let visitorId = null
function readStorage(kind, key) {
  try { return globalThis[kind]?.getItem(key) || null } catch { return null }
}
function writeStorage(kind, key, value) {
  try { globalThis[kind]?.setItem(key, value) } catch { /* private mode */ }
}
export function getAnalyticsIds() {
  if (!sessionId) {
    sessionId = readStorage('sessionStorage', SESSION_KEY)
    if (!sessionId) { sessionId = newId(); writeStorage('sessionStorage', SESSION_KEY, sessionId) }
  }
  if (!visitorId) {
    visitorId = readStorage('localStorage', VISITOR_KEY)
    if (!visitorId) { visitorId = newId(); writeStorage('localStorage', VISITOR_KEY, visitorId) }
  }
  return { sessionId, visitorId }
}

let route = null
let routeStartedAt = 0
let sessionStarted = false
let queue = []
let flushing = false
let flushTimer = null
let flushAt = Infinity
let initialized = false
let tokenProvider = async () => null
let cachedToken = null
let errorBudget = { windowStart: 0, count: 0 }

function apiBase() {
  return String(env.VITE_GAME_API_URL || '').replace(/\/+$/, '')
}
export function getAnalyticsSessionId() {
  return getAnalyticsIds().sessionId
}
// Kept in memory by the app's auth listener so a keepalive flush during
// pagehide can start the request synchronously (no awaited token lookup).
export function setAnalyticsToken(token) {
  cachedToken = typeof token === 'string' && token ? token : null
}
export function currentRoute() {
  if (route) return route
  const pathname = typeof location !== 'undefined' ? location.pathname : '/'
  return routePattern(pathname)
}

function scheduleFlush(delay) {
  const due = Date.now() + delay
  if (flushTimer !== null && due >= flushAt) return
  if (flushTimer !== null) clearTimeout(flushTimer)
  flushAt = due
  flushTimer = setTimeout(() => {
    flushTimer = null
    flushAt = Infinity
    flushAnalytics()
  }, delay)
  if (typeof flushTimer?.unref === 'function') flushTimer.unref()
}

export function track(name, props = null, opts = {}) {
  if (!EVENT_SET.has(name)) return
  const item = {
    name,
    route: String(opts.route !== undefined ? opts.route : currentRoute()).replace(/[^A-Za-z0-9_\-/:]/g, '').slice(0, 160),
    at: new Date().toISOString(),
  }
  if (typeof opts.ms === 'number' && Number.isFinite(opts.ms) && opts.ms >= 0 && opts.ms <= 3600000) {
    item.ms = Math.round(opts.ms)
  }
  const clean = sanitizeProps(props)
  if (Object.keys(clean).length) item.props = clean
  queue.push(item)
  if (queue.length > MAX_QUEUE) queue.splice(0, queue.length - MAX_QUEUE)
  scheduleFlush(queue.length >= MAX_BATCH ? 0 : FLUSH_MS)
}

export async function flushAnalytics({ keepalive = false } = {}) {
  if (flushing || queue.length === 0) return
  const base = apiBase()
  if (!base) { queue = []; return }
  flushing = true
  const batch = queue.splice(0, MAX_BATCH)
  let keep = false
  try {
    let token = cachedToken
    if (!token && !keepalive) {
      try {
        token = await tokenProvider()
        if (typeof token === 'string' && token) cachedToken = token
      } catch { token = null }
    }
    const headers = { 'Content-Type': 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`
    const ids = getAnalyticsIds()
    const init = {
      method: 'POST',
      headers,
      credentials: 'omit',
      redirect: 'error',
      keepalive: !!keepalive,
      body: JSON.stringify({ session_id: ids.sessionId, visitor_id: ids.visitorId, events: batch }),
    }
    if (!keepalive && typeof AbortSignal !== 'undefined' && AbortSignal.timeout) {
      init.signal = AbortSignal.timeout(10000)
    }
    const res = await fetch(`${base}/v1/analytics/events`, init)
    // 4xx means this batch will never be accepted (except a rate limit, which
    // clears on its own). 5xx / network failures are retried on the next flush.
    if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) keep = true
  } catch { keep = false }
  finally {
    if (!keep) {
      queue = [...batch, ...queue].slice(0, MAX_QUEUE)
      scheduleFlush(FLUSH_MS)
    }
    flushing = false
    if (queue.length && keep) scheduleFlush(queue.length >= MAX_BATCH ? 0 : FLUSH_MS)
  }
}

function emitPageLeave(props) {
  if (!route) return
  const dwell = Math.max(0, Math.round(Date.now() - routeStartedAt))
  track('page_leave', props, { route, ms: dwell })
}

export function trackPageView(pathname) {
  const next = routePattern(pathname)
  if (route === next) return
  if (route !== null) emitPageLeave({ next })
  route = next
  routeStartedAt = Date.now()
  if (!sessionStarted) {
    sessionStarted = true
    const startup = {}
    try { startup.w = window.innerWidth; startup.h = window.innerHeight } catch { /* no window */ }
    try {
      if (typeof document !== 'undefined' && document.referrer) {
        const host = new URL(document.referrer).hostname
        if (host && host !== location.hostname) startup.referrer = host.slice(0, 80)
      }
    } catch { /* ignore bad referrer */ }
    track('session_start', startup)
  }
  track('page_view')
}

function reportClientError(kind, error) {
  const now = Date.now()
  if (now - errorBudget.windowStart > 60000) errorBudget = { windowStart: now, count: 0 }
  if (errorBudget.count >= 5) return
  errorBudget.count++
  const name = typeof error?.name === 'string' && error.name ? error.name.slice(0, 60) : kind
  track('js_error', { kind, error_name: name })
}

export function initAnalytics({ getToken } = {}) {
  if (typeof getToken === 'function') tokenProvider = getToken
  if (initialized) return
  initialized = true
  if (typeof window === 'undefined') return
  try {
    getAnalyticsIds()
    window.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        emitPageLeave({ hidden: true })
        routeStartedAt = Date.now()
        flushAnalytics({ keepalive: true })
      } else {
        routeStartedAt = Date.now()
      }
    })
    window.addEventListener('pagehide', () => {
      emitPageLeave({ exit: true })
      flushAnalytics({ keepalive: true })
    })
    window.addEventListener('online', () => {
      track('connection_change', { online: true })
      flushAnalytics()
    })
    window.addEventListener('offline', () => track('connection_change', { online: false }))
    window.addEventListener('error', (event) => reportClientError('error', event?.error))
    window.addEventListener('unhandledrejection', (event) => reportClientError('rejection', event?.reason))
  } catch { /* never break the app for analytics */ }
}

// Test-only reset so each node:test case starts clean.
export function __resetAnalyticsForTests() {
  if (flushTimer !== null) clearTimeout(flushTimer)
  route = null
  routeStartedAt = 0
  sessionStarted = false
  queue = []
  flushing = false
  flushTimer = null
  flushAt = Infinity
  initialized = false
  sessionId = null
  visitorId = null
  errorBudget = { windowStart: 0, count: 0 }
  tokenProvider = async () => null
  cachedToken = null
}
