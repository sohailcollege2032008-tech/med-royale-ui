// Sandbox no-op error reporting — keeps the same export contract as production.
export function pathOnly(value) {
  if (!value) return value
  try {
    const url = new URL(value, 'https://placeholder.invalid')
    return url.origin === 'https://placeholder.invalid'
      ? url.pathname
      : url.origin + url.pathname
  } catch {
    return undefined
  }
}

export function scrubEvent(event) { return event }
export function scrubBreadcrumb(crumb) { return crumb }
export function tagEvent(event) { return event }
export function initErrorReporting() { return false }
export function reportError(error, componentStack) {
  if (import.meta.env?.DEV) {
    console.warn('[sandbox errorReporting]', error?.message || error, componentStack || '')
  }
}
