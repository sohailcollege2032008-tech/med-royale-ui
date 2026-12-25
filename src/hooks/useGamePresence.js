import { useEffect } from 'react'
import { gameService } from '../services/gameService'

// Per mounted tab, with a server TTL. Closing a tab is never a loss command.
export function useGamePresence(gameId, enabled = true) {
  useEffect(() => {
    if (!gameId || !enabled) return
    const tab = crypto.randomUUID()
    const beat = () => gameService.presence(gameId, tab, true).catch(() => {})
    beat()
    const timer = setInterval(beat, 25000)
    return () => {
      clearInterval(timer)
      gameService.presence(gameId, tab, false).catch(() => {})
    }
  }, [gameId, enabled])
}
