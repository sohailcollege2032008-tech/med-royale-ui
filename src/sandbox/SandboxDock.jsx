import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { sandbox } from './mockEngine.js'

const ROUTE_GROUPS = [
  {
    label: 'Public',
    routes: [
      { path: '/', name: 'Landing' },
      { path: '/not-authorized', name: 'Not Authorized' },
      { path: '/test-math', name: 'Math Rendering' },
      { path: '/sound-test', name: 'Sound Test' },
    ],
  },
  {
    label: 'Player',
    routes: [
      { path: '/player/dashboard', name: 'Dashboard' },
      { path: '/player/decks', name: 'Deck Browser' },
      { path: '/player/join', name: 'Join Game' },
      { path: '/player/waiting/ROOM62', name: 'Waiting Room' },
      { path: '/player/game/ROOM62', name: 'Live Game' },
      { path: '/player/profile', name: 'My Profile' },
      { path: '/player/profile/demo_opponent', name: 'Public Profile' },
    ],
  },
  {
    label: '1v1 Duel',
    routes: [
      { path: '/duel/lobby/DUEL_DEMO', name: 'Duel Lobby' },
      { path: '/duel/game/DUEL_DEMO', name: 'Duel Game' },
      { path: '/duel/results/DUEL_DEMO', name: 'Duel Results' },
    ],
  },
  {
    label: 'Host',
    routes: [
      { path: '/host/dashboard', name: 'Host Dashboard' },
      { path: '/host/game/ROOM62', name: 'Host Game Room' },
    ],
  },
  {
    label: 'Tournament',
    routes: [
      { path: '/tournament/create', name: 'Create' },
      { path: '/tournament/join', name: 'Join' },
      { path: '/tournament/TOUR62/lobby', name: 'Lobby' },
      { path: '/tournament/TOUR62/bracket', name: 'Bracket (Host)' },
      { path: '/tournament/TOUR62/wait', name: 'Player Wait' },
      { path: '/tournament/TOUR62/duel/r2m0', name: 'Tournament Duel' },
      { path: '/tournament/TOUR62/live', name: 'Live Spectator' },
    ],
  },
  {
    label: 'Owner',
    routes: [
      { path: '/owner/dashboard', name: 'Owner Dashboard' },
      { path: '/owner/logs', name: 'Owner Logs' },
      { path: '/owner/analytics', name: 'Owner Analytics' },
    ],
  },
]

export default function SandboxDock() {
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [snap, setSnap] = useState(() => ({ ...sandbox.getState() }))

  useEffect(() => {
    return sandbox.subscribe(() => setSnap({ ...sandbox.getState() }))
  }, [])

  // Hide dock completely during clean previews or automated visual screenshots.
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search)
    if (params.get('clean') === '1') return null
  }

  return (
    <div
      data-testid="sandbox-dock"
      dir="ltr"
      style={{
        position: 'fixed',
        bottom: 16,
        left: 16,
        zIndex: 9999,
        fontFamily: 'var(--mono, monospace)',
        fontSize: 11,
      }}
    >
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Open UI Sandbox Controls"
          style={{
            background: 'var(--ink, #1A1A1A)',
            color: 'var(--paper, #F4F1EA)',
            border: '1px solid var(--rule, #C9C2B1)',
            borderRadius: 999,
            padding: '7px 12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 6px 20px rgba(0,0,0,0.22)',
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#3C6E47' }} />
          <span>UI SANDBOX · {snap.role.toUpperCase()}</span>
        </button>
      ) : (
        <div
          style={{
            width: 310,
            maxHeight: '78vh',
            overflowY: 'auto',
            background: 'var(--paper, #F4F1EA)',
            color: 'var(--ink, #1A1A1A)',
            border: '1px solid var(--rule-strong, #1A1A1A)',
            borderRadius: 10,
            padding: 12,
            boxShadow: '0 16px 40px rgba(0,0,0,0.28)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong>MED ROYALE · UI SANDBOX</strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{
                background: 'transparent',
                color: 'inherit',
                border: '1px solid var(--rule)',
                borderRadius: 4,
                padding: '2px 7px',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>

          {/* Role */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ opacity: 0.65, marginBottom: 4 }}>ROLE</div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {['owner', 'host', 'player', 'guest'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => sandbox.setRole(r)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: '1px solid var(--rule)',
                    background: snap.role === r ? 'var(--ink)' : 'var(--paper-2)',
                    color: snap.role === r ? 'var(--paper)' : 'var(--ink)',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Game status */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ opacity: 0.65, marginBottom: 4 }}>GAME STATE</div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {['lobby', 'countdown', 'playing', 'revealing', 'finished'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sandbox.setGameStatus(s)}
                  style={{
                    padding: '4px 7px',
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: '1px solid var(--rule)',
                    background: snap.gameStatus === s ? 'var(--burgundy, #9C3B2E)' : 'var(--paper-2)',
                    color: snap.gameStatus === s ? '#fff' : 'var(--ink)',
                  }}
                >
                  {s}
                </button>
              ))}
              <button
                type="button"
                onClick={() => sandbox.setGamePaused(!snap.gamePaused)}
                style={{
                  padding: '4px 7px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  border: '1px solid var(--rule)',
                  background: snap.gamePaused ? 'var(--gold, #B08944)' : 'var(--paper-2)',
                  color: snap.gamePaused ? '#fff' : 'var(--ink)',
                }}
              >
                {snap.gamePaused ? 'paused ✓' : 'pause'}
              </button>
            </div>
          </div>

          {/* Tournament status */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ opacity: 0.65, marginBottom: 4 }}>TOURNAMENT STATE</div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {['registration', 'ffa', 'bracket', 'break', 'finished'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sandbox.setTournamentStatus(s)}
                  style={{
                    padding: '4px 7px',
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: '1px solid var(--rule)',
                    background: snap.tournamentStatus === s ? 'var(--navy, #2D3E5C)' : 'var(--paper-2)',
                    color: snap.tournamentStatus === s ? '#fff' : 'var(--ink)',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Route navigator */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ opacity: 0.65, marginBottom: 6 }}>JUMP TO SCREEN ({ROUTE_GROUPS.reduce((a, g) => a + g.routes.length, 0)})</div>
            {ROUTE_GROUPS.map((group) => (
              <div key={group.label} style={{ marginBottom: 6 }}>
                <div style={{ fontWeight: 700, fontSize: 10, opacity: 0.7, marginBottom: 3 }}>
                  {group.label}
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {group.routes.map((r) => {
                    const active = location.pathname === r.path
                    return (
                      <button
                        key={r.path}
                        type="button"
                        onClick={() => navigate(r.path)}
                        style={{
                          padding: '3px 6px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          fontSize: 10,
                          border: '1px solid var(--rule)',
                          background: active ? 'var(--ink)' : 'transparent',
                          color: active ? 'var(--paper)' : 'var(--ink)',
                        }}
                      >
                        {r.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => sandbox.reset()}
            style={{
              width: '100%',
              padding: '6px 10px',
              borderRadius: 4,
              border: '1px solid var(--rule-strong)',
              background: 'var(--paper-2)',
              color: 'var(--ink)',
              cursor: 'pointer',
            }}
          >
            Reset Demo State
          </button>
        </div>
      )}
    </div>
  )
}
