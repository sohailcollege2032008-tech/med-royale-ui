import { tournamentService } from '../../services/tournamentService'
import { roomService } from '../../services/gameService'
import React, { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Hash } from 'lucide-react'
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
    <div className="ar" dir="rtl" style={{
      minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)',
      display: 'flex', flexDirection: 'column', fontFamily: 'var(--arabic)',
    }}>

      <header className="mr-masthead">
        <Link to="/player/dashboard" style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          fontSize: 13.5, fontWeight: 600, color: 'var(--ink-2)', textDecoration: 'none', padding: '6px 0',
        }}>
          <ArrowRight size={16} /> الرئيسية
        </Link>

        <span style={{ fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 800, color: 'var(--ink)' }}>
          Med Royale
        </span>

        <span className="tag tag-burgundy">دخول غرفة</span>
      </header>

      <main style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '32px 16px 96px',
      }}>
        <div className="card mr-fade-up" style={{
          width: '100%', maxWidth: 440,
          padding: 'clamp(26px, 5vw, 36px) clamp(18px, 4vw, 30px)',
          boxShadow: 'var(--shadow-2)',
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: 'var(--r-md)',
            background: 'color-mix(in srgb, var(--burgundy) 12%, transparent)',
            color: 'var(--burgundy)', margin: '0 auto 14px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Hash size={22} />
          </div>

          <h1 style={{
            fontSize: 'clamp(24px, 5vw, 30px)', fontWeight: 800,
            margin: '0 0 6px', textAlign: 'center', color: 'var(--ink)',
          }}>
            أدخل كود الغرفة
          </h1>
          <p style={{ fontSize: 13.5, color: 'var(--ink-3)', textAlign: 'center', margin: '0 0 24px' }}>
            اطلب الكود المكوّن من 6 حروف أو أرقام من منظّم المسابقة
          </p>

          <form onSubmit={handleJoin}>
            <div
              dir="ltr"
              style={{ position: 'relative', marginBottom: 16, cursor: 'text' }}
              onClick={() => inputRef.current?.focus()}
            >
              <div className="mr-code-row">
                {[0, 1, 2, null, 3, 4, 5].map((charIdx, i) => {
                  if (charIdx === null) return (
                    <div key="sep" style={{
                      width: 10, display: 'flex', alignItems: 'center',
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
                aria-label="كود الغرفة"
                style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'text' }}
                autoComplete="off"
                autoFocus
              />
            </div>

            {previewMeta && (
              <div style={{
                border: `1px solid ${previewMeta.tone}`,
                background: `color-mix(in srgb, ${previewMeta.tone} 10%, var(--paper-2))`,
                borderRadius: 'var(--r-sm)', padding: '9px 12px', marginBottom: 16, textAlign: 'center',
              }}>
                <p style={{ fontSize: 12.5, fontWeight: 600, color: previewMeta.tone, margin: 0, textAlign: 'center' }}>
                  {previewMeta.text}
                </p>
              </div>
            )}

            {gameInProgress && (
              <div style={{
                border: '1px solid var(--gold)', background: 'color-mix(in srgb, var(--gold) 10%, var(--paper-2))',
                borderRadius: 'var(--r-sm)', padding: '12px 14px', marginBottom: 16,
              }}>
                <p style={{ fontWeight: 700, fontSize: 13, color: 'var(--gold)', margin: 0 }}>المسابقة شغالة حالياً!</p>
                <p style={{ fontSize: 12, color: 'var(--ink-2)', margin: '4px 0 0' }}>لو المنظّم قبلك هتدخل وتحل الأسئلة الباقية.</p>
              </div>
            )}

            <div style={{ marginBottom: 18 }}>
              <label htmlFor="mr-join-nickname" style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 6 }}>
                اسمك في المسابقة
              </label>
              <input
                id="mr-join-nickname"
                type="text"
                placeholder="اكتب اسمك"
                maxLength={30}
                value={nickname}
                onChange={e => setNickname(e.target.value)}
                dir="rtl"
                style={{
                  width: '100%', boxSizing: 'border-box', minHeight: 46,
                  border: '1.5px solid var(--rule-strong)',
                  borderRadius: 'var(--r-sm)', background: 'var(--paper)',
                  color: 'var(--ink)', fontFamily: 'var(--arabic)', fontSize: 14.5, fontWeight: 500,
                  padding: '10px 14px', outline: 'none',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="btn btn-burgundy btn-lg"
              style={{
                width: '100%',
                cursor: loading || code.length !== 6 ? 'not-allowed' : 'pointer',
                opacity: loading || code.length !== 6 ? 0.45 : 1,
              }}
            >
              {loading ? 'جاري إرسال الطلب…' : gameInProgress ? 'اطلب الدخول للمسابقة' : 'انضم للغرفة'}
            </button>

            {submitError && (
              <p role="alert" style={{ marginTop: 12, fontSize: 13, fontWeight: 600, color: 'var(--alert)', textAlign: 'center' }}>{submitError}</p>
            )}
          </form>
        </div>
      </main>

      <footer className="rule mr-footer-safe" style={{
        padding: '14px clamp(16px, 3vw, 28px)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        background: 'var(--paper-2)',
      }}>
        <button
          onClick={() => useAuthStore.getState().signOut()}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--arabic)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink-3)',
          }}
        >تسجيل الخروج</button>
        <span style={{ fontSize: 12, color: 'var(--ink-4)' }}>Med Royale</span>
      </footer>

    </div>
  )
}
