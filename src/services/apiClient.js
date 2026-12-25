// Sandbox API client — preserves the exact production export contract
// while routing all /v1/* calls to the in-browser MockSandboxEngine.
import { sandbox } from '../sandbox/mockEngine.js'

export class ApiError extends Error {
  constructor(code, status) {
    super(code)
    this.code = code
    this.status = status
  }
}

export const idPath = (value) => encodeURIComponent(String(value))

export async function accessToken() {
  if (sandbox.getState().role === 'guest') {
    throw new ApiError('يجب تسجيل الدخول', 401)
  }
  return `sandbox-token-${sandbox.getCurrentProfile().id}`
}

export async function api(path, { method = 'GET', body } = {}) {
  if (!path.startsWith('/v1/')) throw new ApiError('مسار خدمة غير صالح', 400)
  const data = await sandbox.request(path, { method, body })
  if (method !== 'GET' && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('mr-domain-command', { detail: { path } }),
    )
  }
  return data
}

export const command = (path, body = {}) => api(path, { method: 'POST', body })

export const clearCreationAttempts = () => {}

export async function createCommand(path, body) {
  return api(path, { method: 'POST', body })
}

export async function allPages(path, { signal } = {}) {
  const data = await api(path, { signal })
  return Array.isArray(data?.items) ? data.items : []
}
