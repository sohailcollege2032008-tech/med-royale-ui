import { getSupabase } from '../lib/supabase'
import { api, accessToken } from './apiClient'
import { closeLiveResources } from './liveResource'

export const authService = {
  accessToken,
  async signIn() {
    const { error } = await getSupabase().auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: 'openid email profile',
      },
    })
    if (error) throw new Error('تعذر تسجيل الدخول بجوجل')
  },
  async me() {
    return api('/v1/me')
  },
  async updateProfile(fields) {
    return api('/v1/me', { method: 'PATCH', body: fields })
  },
  async signOut() {
    closeLiveResources()
    const { error } = await getSupabase().auth.signOut({ scope: 'local' })
    if (error) throw new Error('تعذر إنهاء الجلسة؛ حاول تاني')
  },
}
