import { useEffect, useState } from 'react'
import { storageService } from '../services/storageService'

export default function QuestionImage({ src, alt = '', className = '', style }) {
  const [url, setUrl] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  useEffect(() => {
    let active = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset per-src state before the async resolve
    setUrl(null); setLoaded(false); setError(false)
    storageService.resolve(src).then(value => { if (active) setUrl(value) }).catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [src])
  if (!src || error) return null
  return (
    <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 'var(--r-sm)', background: 'var(--paper-2)', marginTop: style?.marginTop ?? 0 }}>
      {!loaded && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'var(--paper-3)',
          animation: 'mr-pulse-bg 1.4s ease-in-out infinite',
        }} />
      )}
      {url && (
        <img
          src={url}
          alt={alt}
          style={{ ...style, marginTop: 0, display: 'block' }}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          className={`transition-all duration-300 ${className} ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  )
}
