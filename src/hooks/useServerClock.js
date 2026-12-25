import { useEffect, useRef, useState } from 'react'
import { api } from '../services/apiClient'
export function useServerClock() {
  const offset = useRef(0)
  const [revision, setRevision] = useState(0)
  // eslint-disable-next-line react-hooks/refs -- consumers key effects on .revision so they re-run when the offset lands
  offset.revision = revision
  useEffect(() => {
    let stopped = false
    const started = Date.now()
    api('/v1/clock')
      .then((result) => {
        const timestamp =
          typeof result.server_time === 'number'
            ? result.server_time
            : Date.parse(result.server_time)
        if (!stopped && Number.isFinite(timestamp)) {
          offset.current = timestamp - (started + Date.now()) / 2
          setRevision((value) => value + 1)
        }
      })
      .catch(() => {})
    return () => {
      stopped = true
    }
  }, [])
  return offset
}
