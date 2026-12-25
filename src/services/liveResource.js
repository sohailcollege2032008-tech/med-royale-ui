// Sandbox live resource watcher — mirrors the production watchResource contract
// and reacts immediately to local mock state mutations.
const resources = new Set()

export function closeLiveResources() {
  ;[...resources].forEach((close) => close())
}

export function watchResource({
  load,
  onData,
  onError = () => {},
}) {
  let closed = false
  const controller = new AbortController()

  const refresh = async () => {
    if (closed) return
    try {
      const result = await load(controller.signal)
      if (!closed) onData(result)
    } catch (error) {
      if (!closed && error?.name !== 'AbortError') onError(error)
    }
  }

  const onUpdate = () => refresh()

  if (typeof window !== 'undefined') {
    window.addEventListener('mr-sandbox-update', onUpdate)
    window.addEventListener('mr-domain-command', onUpdate)
  }

  const close = () => {
    if (closed) return
    closed = true
    controller.abort()
    if (typeof window !== 'undefined') {
      window.removeEventListener('mr-sandbox-update', onUpdate)
      window.removeEventListener('mr-domain-command', onUpdate)
    }
    resources.delete(close)
  }

  resources.add(close)
  refresh()
  return close
}
