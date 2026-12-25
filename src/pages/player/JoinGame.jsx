import { tournamentService } from '../../services/tournamentService'
import { roomService } from '../../services/gameService'



import React, { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'



import { useAuth } from '../../hooks/useAuth'
import { useAuthStore } from '../../stores/authStore'
import { addActiveTournamentId } from '../../utils/activeTournament'
import { track } from '../../lib/analytics.js'

export default function JoinGame() {
  const { profile, session } = useAuth()
  const [code, setCode]         = useState('')
  const [nickname, setNickname] = useState('')
  const [loading, setLoading]   = useState(false)
  const [previewStatus, setPreviewStatus] = useState(null)
  const [submitError, setSubmitError]   = useState(null)
  const navigate = useNavigate()
  const inputRef = useRef(null)

  React.useEffect(() => {
    if (profile?.display_name && !nickname)
      setNickname(profile.display_name)
  }, [profile?.display_name])

  React.useEffect(() => { if(code.length!==6){setPreviewStatus(null);return} let active=true; roomService.preview(code.toUpperCase()).then(data=>{if(active){const kind=data.status || data.kind || 'found';setPreviewStatus(data.status || data.kind || 'not_found');track('join_code_preview',{ok:true,kind:String(kind).slice(0,24)})}}).catch(error=>{if(active){setPreviewStatus('not_found');track('join_code_preview',{ok:false,kind:'not_found',status:Number(error?.status)||0})}});return()=>{active=false} }, [code])

  const handleJoin = async e => { e.preventDefault(); if(code.length!==6 || !session) return; setLoading(true); setSubmitError(null); try { const preview=await roomService.preview(code.toUpperCase());if(preview.status==='tournament'){const joined=await tournamentService.join(code.toUpperCase());const tid=joined.id||joined.tournament_id;addActiveTournamentId(tid);track('join_submit',{ok:true,kind:'tournament'});navigate(`/tournament/${tid}/wait`);return}const result=await roomService.join(code.toUpperCase()); if(result.tournament_id){addActiveTournamentId(result.tournament_id);track('join_submit',{ok:true,kind:'tournament'});navigate(`/tournament/${result.tournament_id}/wait`)} else {const kind=String(result.status||'joined').slice(0,24);track('join_submit',{ok:true,kind});navigate(`/player/${['active','approved'].includes(result.status)?'game':'waiting'}/${result.id}`)} } catch(err){track('join_submit',{ok:false,status:Number(err?.status)||0});setSubmitError(err.message || 'تعذر الدخول؛ حاول تاني')} finally{setLoading(false)} }

  const gameInProgress = previewStatus === 'playing' || previewStatus === 'revealing'

  return (
    <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', display: 'flex', flexDirection: 'column' }}>

      {/* ── Masthead ───────────────────────────────────────────────────── */}
      <header style={{
        borderBottom: '3px double var(--rule-strong)',
        padding: '13px 20px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <Link to="/player/dashboard" style={{
          fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
          textTransform: 'uppercase', color: 'var(--ink-3)', textDecoration: 'none',
        }}>← Back</Link>

        <svg width={28} height={28} viewBox="0 0 100 100" fill="none" aria-label="Med Royale">
          <circle cx="50" cy="50" r="46" stroke="var(--ink)" strokeWidth="1.5" />
          <circle cx="50" cy="50" r="40" stroke="var(--ink)" strokeWidth="0.75" opacity="0.4" />
          <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
            fontFamily="Fraunces, Georgia, serif" fontSize="28" fontWeight="500" fill="var(--ink)">MR</text>
        </svg>

        <span className="folio">Join · Room</span>
      </header>

      {/* ── Main ───────────────────────────────────────────────────────── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
        <div style={{ width: '100%', maxWidth: 380 }}>

          {/* Chapter label */}
          <p className="folio" style={{ textAlign: 'center', marginBottom: 16, letterSpacing: '0.28em' }}>— CHAPTER II · ADMISSION —</p>

          {/* Headline */}
          <h1 style={{
            fontFamily: 'var(--serif)', fontWeight: 400,
            fontSize: 'clamp(30px, 7vw, 52px)', lineHeight: 1.0,
            letterSpacing: '-0.025em', margin: '0 0 40px', textAlign: 'center',
            color: 'var(--ink)',
          }}>
            What is the<br />
            <em style={{ fontWeight: 300 }}>room code?</em>
          </h1>

          <form onSubmit={handleJoin}>

            {/* ── Character boxes ───────────────────────────────────── */}
            <div
              style={{ position: 'relative', marginBottom: 12, cursor: 'text' }}
              onClick={() => inputRef.current?.focus()}
            >
              <div style={{ display: 'flex', justifyContent: 'center', gap: 5, pointerEvents: 'none' }}>
                {[0, 1, 2, null, 3, 4, 5].map((charIdx, i) => {
                  if (charIdx === null) return (
                    <div key="sep" style={{
                      width: 14, display: 'flex', alignItems: 'flex-end',
                      paddingBottom: 14, justifyContent: 'center',
                      fontFamily: 'var(--mono)', fontSize: 18, color: 'var(--rule)',
                    }}>—</div>
                  )
                  const ch = code[charIdx] || ''
                  return (
                    <div key={i} style={{
                      width: 44, height: 68,
                      border: '1px solid var(--ink)', borderBottomWidth: 2,
                      background: ch ? 'var(--paper-2)' : 'var(--paper)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'var(--serif)', fontSize: 30, fontWeight: 500,
                      color: 'var(--ink)', transition: 'background 120ms',
                    }}>{ch}</div>
                  )
                })}
              </div>
              <input
                ref={inputRef}
                type="text"
                maxLength={6}
                value={code}
                onChange={e => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())}
                style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'text' }}
                autoComplete="off"
                autoFocus
              />
            </div>

            <p style={{ fontFamily: 'var(--sans)', fontSize: 12, color: 'var(--ink-4)', textAlign: 'center', marginBottom: 32 }}>
              Ask your host for the 6-character code.
            </p>

            {/* ── Nickname ─────────────────────────────────────────── */}
            <div style={{ marginBottom: 16 }}>
              <div className="folio" style={{ marginBottom: 8 }}>Nickname</div>
              <input
                type="text"
                placeholder="اسمك في اللعبة"
                maxLength={30}
                value={nickname}
                onChange={e => setNickname(e.target.value)}
                dir="rtl"
                style={{
                  width: '100%', boxSizing: 'border-box',
                  border: '1px solid var(--rule)', borderBottomWidth: '2px',
                  borderColor: 'var(--ink)', background: 'var(--paper-2)',
                  color: 'var(--ink)', fontFamily: 'var(--arabic)', fontSize: 15,
                  padding: '11px 14px', outline: 'none',
                  transition: 'border-color 150ms',
                }}
              />
            </div>

            {/* ── Game-in-progress notice ───────────────────────────── */}
            {gameInProgress && (
              <div style={{
                border: '1px solid var(--gold)', background: 'rgba(176,137,68,0.06)',
                padding: '12px 16px', marginBottom: 16,
              }}>
                <p className="ar" style={{ fontWeight: 600, fontSize: 13, color: 'var(--gold)', margin: 0 }}>الجيم شغال دلوقتى!</p>
                <p className="ar" style={{ fontSize: 12, color: 'var(--ink-3)', margin: '4px 0 0' }}>لو الهوست قبلك هتدخل وتحل الأسئلة الباقية.</p>
              </div>
            )}

            {/* ── Submit ───────────────────────────────────────────── */}
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '14px 20px', background: 'var(--ink)', color: 'var(--paper)',
                border: '1px solid var(--ink)', fontFamily: 'var(--sans)', fontSize: 14, fontWeight: 500,
                cursor: loading || code.length !== 6 ? 'not-allowed' : 'pointer',
                opacity: loading || code.length !== 6 ? 0.4 : 1,
                transition: 'opacity 150ms',
              }}
            >
              {loading ? 'Requesting…' : gameInProgress ? 'اطلب الدخول' : 'Request to Join →'}
            </button>
            {submitError && (
              <p role="alert" className="ar" style={{ marginTop: 12, fontSize: 13, color: 'var(--alert)', textAlign: 'center' }}>{submitError}</p>
            )}

          </form>
        </div>
      </main>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer style={{
        borderTop: '1px solid var(--rule)', padding: '12px 20px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <button
          onClick={() => useAuthStore.getState().signOut()}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: 'var(--ink-4)',
          }}
        >Sign Out</button>
        <span className="folio">Player · Join</span>
      </footer>

    </div>
  )
}
