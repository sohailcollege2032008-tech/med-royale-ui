// Sandbox Supabase shim — mimics the minimal auth/storage/realtime surface
// used by the frontend so UI collaboration works 100% offline with zero backend.
import { sandbox } from '../sandbox/mockEngine.js'

const listeners = new Set()

function makeSession() {
  const state = sandbox.getState()
  if (state.role === 'guest') return null
  const profile = sandbox.getCurrentProfile()
  return {
    access_token: `sandbox-token-${profile.id}-${state.role}`,
    refresh_token: 'sandbox-refresh-token',
    token_type: 'bearer',
    expires_in: 3600,
    user: {
      id: `00000000-0000-4000-8000-000000000001`,
      email: profile.email,
      user_metadata: { full_name: profile.display_name, role: profile.role },
    },
  }
}

sandbox.subscribe((reason) => {
  if (reason === 'role' || reason === 'reset') {
    const session = makeSession()
    const event = session ? 'SIGNED_IN' : 'SIGNED_OUT'
    listeners.forEach((cb) => {
      try { cb(event, session) } catch { /* ignore listener errors */ }
    })
  }
})

const mockClient = {
  auth: {
    async getSession() {
      return { data: { session: makeSession() }, error: null }
    },
    onAuthStateChange(cb) {
      listeners.add(cb)
      return {
        data: {
          subscription: {
            unsubscribe: () => listeners.delete(cb),
          },
        },
      }
    },
    async signInWithOAuth() {
      if (sandbox.getState().role === 'guest') {
        sandbox.setRole('player')
      } else {
        const session = makeSession()
        listeners.forEach((cb) => cb('SIGNED_IN', session))
      }
      return { data: { provider: 'google', url: null }, error: null }
    },
    async signOut() {
      sandbox.setRole('guest')
      return { error: null }
    },
  },
  realtime: {
    async setAuth() {},
  },
  channel() {
    const ch = {
      on() { return ch },
      subscribe(cb) {
        setTimeout(() => cb?.('SUBSCRIBED'), 10)
        return ch
      },
    }
    return ch
  },
  removeChannel() {},
  storage: {
    from() {
      return {
        async uploadToSignedUrl(path) {
          return { data: { path }, error: null }
        },
      }
    },
  },
}

export function getSupabase() {
  return mockClient
}
