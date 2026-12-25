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
  const [focused, setFocused]   = useState(false)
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
  const activeIdx = Math.min(code.length, 5)

  const previewMeta = {
    lobby:      { text: 'الغرفة جاهزة في انتظار البدء', tone: 'var(--success)' },
    found:      { text: 'تم العثور على الغرفة', tone: 'var(--success)' },
    tournament: { text: 'هذا كود بطولة — سيتم تحويلك تلقائياً', tone: 'var(--gold)' },
    not_found:  { text: 'لم يتم العثور على غرفة بهذا الكود', tone: 'var(--alert)' },
  }[previewStatus]

  return (
    <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column' }}>

      {/* ── Masthead ───────────────────────────────────────────────────── */}
      <header className="mr-masthead">
        <Link to="/player/dashboard" style={{
          fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
          textTransform: 'uppercase', color: 'var(--ink-3)', textDecoration: 'none', padding: '6px 0',
        }}>← Back</Link>

        <svg width={30} height={30} viewBox="0 0 100 100" fill="none" aria-label="Med Royale">
          <circle cx="50" cy="50" r="46" stroke="var(--ink)" strokeWidth="1.5" />
          <circle cx="50" cy="50" r="40" stroke="var(--ink)" strokeWidth="0.75" opacity="0.4" />
          <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
            fontFamily="Fraunces, Georgia, serif" fontSize="28" fontWeight="500" fill="var(--ink)">MR</text>
        </svg>

        <span className="folio">Join · Room</span>
      </header>

      {/* ── Main ───────────────────────────────────────────────────────── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '36px 18px' }}>
        <div className="mr-fade-up" style={{
          width: '100%', maxWidth: 440,
          background: 'var(--paper-2)',
          border: '1px solid var(--rule)',
          borderTop: '3px double var(--rule-strong)',
          borderRadius: 'var(--r-sm)',
          padding: 'clamp(28px, 5vw, 40px) clamp(18px, 4vw, 32px)',
          boxShadow: 'var(--shadow-2)',
        }}>

          <p className="folio" style={{ textAlign: 'center', marginBottom: 12, letterSpacing: '0.24em', color: 'var(--burgundy)' }}>
            CHAPTER I · ADMISSION
          </p>

          <h1 style={{
            fontFamily: 'var(--serif)', fontWeight: 400,
            fontSize: 'clamp(30px, 7vw, 46px)', lineHeight: 1.04,
            letterSpacing: '-0.025em', margin: '0 0 28px', textAlign: 'center',
            color: 'var(--ink)',
          }}>
            What is the<br />
            <em style={{ fontWeight: 400, color: 'var(--burgundy)' }}>room code?</em>
          </h1>

          <form onSubmit={handleJoin}>
            {/* Character boxes */}
            <div
              style={{ position: 'relative', marginBottom: 12, cursor: 'text' }}
              onClick={() => inputRef.current?.focus()}
            >
              <div className="mr-code-row">
                {[0, 1, 2, null, 3, 4, 5].map((charIdx, i) => {
                  if (charIdx === null) return (
                    <div key="sep" style={{
                      width: 12, display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontFamily: 'var(--mono)', fontSize: 16, color: 'var(--ink-4)',
                    }}>–</div>
                  )
                  const ch = code[charIdx] || ''
                  const isActive = focused && charIdx === activeIdx
                  return (
                    <div
                      key={i}
                      className={`mr-code-box ${ch ? 'mr-code-box-filled' : ''} ${isActive ? 'mr-code-box-active' : ''}`}
                    >
                      {ch}
                    </div>
                  )
                })}
              </div>
              <input
                ref={inputRef}
                type="text"
                maxLength={6}
                value={code}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={e => {
                  setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())
                  setSubmitError(null)
                }}
                aria-label="Room code"
                style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'text' }}
                autoComplete="off"
                autoFocus
              />
            </div>

            <p className="ar" style={{ fontSize: 12.5, color: 'var(--ink-3)', textAlign: 'center', marginBottom: 22 }}>
              اطلب الكود المكوّن من 6 حروف أو أرقام من الهوست
            </p>

            {/* Live Preview Status Pill */}
            {previewMeta && (
              <div style={{
                border: `1px solid ${previewMeta.tone}`,
                background: `color-mix(in srgb, ${previewMeta.tone} 8%, var(--paper))`,
                borderRadius: 'var(--r-sm)', padding: '9px 12px', marginBottom: 18, textAlign: 'center',
              }}>
                <p className="ar" style={{ fontSize: 12.5, fontWeight: 600, color: previewMeta.tone, margin: 0, textAlign: 'center' }}>
                  {previewMeta.text}
                </p>
              </div>
            )}

            {/* Game-in-progress notice */}
            {gameInProgress && (
              <div style={{
                border: '1px solid var(--gold)', background: 'color-mix(in srgb, var(--gold) 10%, var(--paper))',
                borderRadius: 'var(--r-sm)', padding: '12px 14px', marginBottom: 18,
              }}>
                <p className="ar" style={{ fontWeight: 600, fontSize: 13, color: 'var(--gold)', margin: 0 }}>الجيم شغال دلوقتى!</p>
                <p className="ar" style={{ fontSize: 12, color: 'var(--ink-2)', margin: '4px 0 0' }}>لو الهوست قبلك هتدخل وتحل الأسئلة الباقية.</p>
              </div>
            )}

            {/* Nickname */}
            <div style={{ marginBottom: 18 }}>
              <label htmlFor="mr-join-nickname" className="folio" style={{ display: 'block', marginBottom: 7 }}>Nickname</label>
              <input
                id="mr-join-nickname"
                type="text"
                placeholder="اسمك في اللعبة"
                maxLength={30}
                value={nickname}
                onChange={e => setNickname(e.target.value)}
                dir="rtl"
                style={{
                  width: '100%', boxSizing: 'border-box', minHeight: 46,
                  border: '1px solid var(--rule)', borderBottom: '2px solid var(--ink)',
                  borderRadius: 'var(--r-sm)', background: 'var(--paper)',
                  color: 'var(--ink)', fontFamily: 'var(--arabic)', fontSize: 15,
                  padding: '10px 14px', outline: 'none',
                }}
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="btn btn-solid btn-lg"
              style={{
                width: '100%', justifyContent: 'center',
                cursor: loading || code.length !== 6 ? 'not-allowed' : 'pointer',
                opacity: loading || code.length !== 6 ? 0.42 : 1,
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
        borderTop: '1px solid var(--rule)', padding: '14px clamp(16px, 3vw, 36px)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <button
          onClick={() => useAuthStore.getState().signOut()}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: 'var(--ink-3)',
          }}
        >Sign Out</button>
        <span className="folio">Player · Join</span>
      </footer>

    </div>
  )
}
