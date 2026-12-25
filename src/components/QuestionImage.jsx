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
    <div className="relative overflow-hidden rounded-xl">
      {!loaded && <div className="absolute inset-0 bg-gray-800 animate-pulse rounded-xl" />}
      {url && <img src={url} alt={alt} style={style} onLoad={() => setLoaded(true)} onError={() => setError(true)}
        className={`transition-all duration-500 ${className} ${loaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'}`} />}
    </div>
  )
}
