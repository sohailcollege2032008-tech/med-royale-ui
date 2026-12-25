import { create } from 'zustand'
import { getSupabase } from '../lib/supabase'
import { authService } from '../services/authService'
import { closeLiveResources } from '../services/liveResource'
import { clearCreationAttempts } from '../services/apiClient'
import { track } from '../lib/analytics.js'

let generation = 0
let stopAuth = null
let lastAuthKey = null
export const useAuthStore = create((set, get) => ({
  session: null,
  profile: null,
  loading: true,
  initialized: false,
  error: null,
  setAuth: (session, profile) =>
    set({ session, profile, loading: false, initialized: true, error: null }),
  clearAuth: () => {
    generation++
    lastAuthKey = null
    closeLiveResources()
    clearCreationAttempts()
    set({
      session: null,
      profile: null,
      loading: false,
      initialized: true,
      error: null,
    })
  },
  initialize: () => {
    stopAuth?.()
    let active = true
    const accept = async (rawSession) => {
      const turn = ++generation
      if (!rawSession) {
        if (active) get().clearAuth()
        return
      }
      try {
        const result = await authService.me()
        if (!active || turn !== generation) return
        const profile = result.profile
        if (!profile?.id || !['player', 'host', 'owner'].includes(profile.role))
          throw new Error('identity_unresolved')
        // Application UID stays the legacy TEXT id. Auth UUID is never silently
        // substituted, and no role/profile/Google linking is written client-side.
        const authKey = `${profile.id}:${profile.role}`
        if (lastAuthKey !== authKey) {
          lastAuthKey = authKey
          track('auth_resolved', { role: profile.role })
        }
        get().setAuth(
          {
            uid: profile.id,
            authUserId: rawSession.user.id,
            email: profile.email || null,
            role: profile.role,
          },
          profile,
        )
      } catch (error) {
        if (active && turn === generation) {
          track('auth_error', { status: Number(error?.status) || 0 })
          set({
            session: null,
            profile: null,
            loading: false,
            initialized: true,
            error:
              error.status === 403
                ? 'الحساب محتاج مراجعة قبل ربط بياناته'
                : 'تعذر تحميل حسابك؛ حاول تسجيل الدخول تاني',
          })
        }
      }
    }
    let subscription
    try {
      const client = getSupabase()
      const result = client.auth.onAuthStateChange((_event, session) => {
        // Supabase callback is synchronous: defer API calls to avoid auth lock deadlocks.
        setTimeout(() => {
          if (active) accept(session)
        }, 0)
      })
      subscription = result.data.subscription
      client.auth
        .getSession()
        .then(({ data, error }) => {
          if (!active) return
          if (error) get().clearAuth()
          else accept(data.session)
        })
        .catch(() => {
          if (active) get().clearAuth()
        })
    } catch {
      set({
        loading: false,
        initialized: true,
        error: 'إعدادات اتصال المنصة غير مكتملة',
      })
    }
    const cleanup = () => {
      active = false
      generation++
      subscription?.unsubscribe()
      if (stopAuth === cleanup) stopAuth = null
    }
    stopAuth = cleanup
    return cleanup
  },
  fetchProfile: async () => {
    const result = await authService.me()
    set({ profile: result.profile, loading: false, initialized: true })
  },
  signOut: async () => {
    await authService.signOut()
    get().clearAuth()
  },
}))
