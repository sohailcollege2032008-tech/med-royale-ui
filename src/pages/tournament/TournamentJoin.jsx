import { tournamentService } from '../../services/tournamentService'
import { useState, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { addActiveTournamentId } from '../../utils/activeTournament'
import { soundManager } from '../../utils/soundManager'
import { track } from '../../lib/analytics.js'

export default function TournamentJoin() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const inputRef = useRef(null)

  const [searchParams] = useSearchParams()
  const [code,           setCode]           = useState(
    () => (searchParams.get('code') || '').trim().toUpperCase().slice(0, 6)
  )
  const [focused,        setFocused]        = useState(false)
  const [loading,        setLoading]        = useState(false)
  const [success,        setSuccess]        = useState(false)
  const [tournamentId,   setTournamentId]   = useState(null)
  const [tournamentTitle, setTournamentTitle] = useState('')
  const [error,          setError]          = useState(null)

  const handleJoin=async()=>{const trimmed=code.trim().toUpperCase();if(trimmed.length!==6)return setError('الكود لازم يكون ست حروف');if(!session)return setError('سجل الدخول الأول');setLoading(true);setError(null);try{const result=await tournamentService.join(trimmed);const id=result.id||result.tournament_id;addActiveTournamentId(id);soundManager.playJoin();track('tournament_join_submit',{ok:true,spectator:!!result.spectator});setTournamentId(id);setTournamentTitle(result.title||'');if(result.spectator)navigate(`/tournament/${id}/wait`,{state:{spectator:true}});else setSuccess(true)}catch(error){track('tournament_join_submit',{ok:false,status:Number(error?.status)||0});setError(error.message)}finally{setLoading(false)}}

  const activeIdx = Math.min(code.length, 5)

  /* ── Success state ──────────────────────────────────────────────────────── */
  if (success) {
    return (
      <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column' }}>

        <header className="mr-masthead">
          <span className="folio" style={{ flex: 1 }}>Tournament</span>
          <svg width={30} height={30} viewBox="0 0 100 100" fill="none" aria-label="Med Royale">
            <circle cx="50" cy="50" r="46" stroke="var(--ink)" strokeWidth="1.5" />
            <circle cx="50" cy="50" r="40" stroke="var(--ink)" strokeWidth="0.75" opacity="0.4" />
            <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
              fontFamily="Fraunces, Georgia, serif" fontSize="28" fontWeight="500" fill="var(--ink)">MR</text>
          </svg>
          <span className="folio" style={{ flex: 1, textAlign: 'right', color: 'var(--gold)' }}>Registered</span>
        </header>

        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '36px 20px', textAlign: 'center' }}>
          <div className="mr-fade-up" style={{
            width: '100%', maxWidth: 420, background: 'var(--paper-2)',
            border: '1px solid var(--gold)', borderTop: '3px double var(--gold)',
            borderRadius: 'var(--r-sm)', padding: '36px 28px', boxShadow: 'var(--shadow-2)',
          }}>
            <p className="folio" style={{ marginBottom: 12, letterSpacing: '0.24em', color: 'var(--gold)' }}>REGISTERED</p>

            <h1 style={{
              fontFamily: 'var(--serif)', fontWeight: 400,
              fontSize: 'clamp(34px, 7vw, 52px)', lineHeight: 1.0,
              letterSpacing: '-0.025em', margin: '0 0 20px', color: 'var(--ink)',
            }}>
              You're <em style={{ fontWeight: 400, color: 'var(--gold)' }}>enrolled.</em>
            </h1>

            <div style={{
              border: '1px solid var(--rule)', background: 'var(--paper)',
              borderRadius: 'var(--r-sm)', padding: '14px 18px', marginBottom: 24,
            }}>
              <p className="ar" style={{ fontWeight: 600, fontSize: 14, color: 'var(--gold)', margin: '0 0 4px', textAlign: 'center' }}>تم التسجيل بنجاح</p>
              <p className="ar" style={{ fontSize: 13.5, color: 'var(--ink-2)', margin: 0, textAlign: 'center' }}>
                تم تسجيلك في بطولة <strong style={{ color: 'var(--ink)' }}>{tournamentTitle}</strong>
              </p>
              <p className="ar" style={{ fontSize: 12, color: 'var(--ink-3)', margin: '6px 0 0', textAlign: 'center' }}>انتظر بدء المرحلة الأولى</p>
            </div>

            <button
              onClick={() => navigate(`/tournament/${tournamentId}/wait`)}
              className="btn btn-solid btn-lg ar"
              style={{ width: '100%', fontFamily: 'var(--arabic)' }}
            >
              انتقل لصفحة الانتظار
            </button>
          </div>
        </main>

        <footer style={{ borderTop: '1px solid var(--rule)', padding: '14px 20px', display: 'flex', justifyContent: 'center' }}>
          <span className="folio">Player · Tournament</span>
        </footer>

      </div>
    )
  }

  /* ── Join form ──────────────────────────────────────────────────────────── */
  return (
    <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column' }}>

      <header className="mr-masthead">
        <button
          onClick={() => navigate('/player/dashboard')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: 'var(--ink-3)', padding: '6px 0',
          }}
        >
          ← Back
        </button>

        <svg width={30} height={30} viewBox="0 0 100 100" fill="none" aria-label="Med Royale">
          <circle cx="50" cy="50" r="46" stroke="var(--ink)" strokeWidth="1.5" />
          <circle cx="50" cy="50" r="40" stroke="var(--ink)" strokeWidth="0.75" opacity="0.4" />
          <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
            fontFamily="Fraunces, Georgia, serif" fontSize="28" fontWeight="500" fill="var(--ink)">MR</text>
        </svg>

        <span className="folio">Join · Tournament</span>
      </header>

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '36px 18px' }}>
        <div className="mr-fade-up" style={{
          width: '100%', maxWidth: 440,
          background: 'var(--paper-2)',
          border: '1px solid var(--rule)',
          borderTop: '3px double var(--gold)',
          borderRadius: 'var(--r-sm)',
          padding: 'clamp(28px, 5vw, 40px) clamp(18px, 4vw, 32px)',
          boxShadow: 'var(--shadow-2)',
        }}>

          <p className="folio" style={{ textAlign: 'center', marginBottom: 12, letterSpacing: '0.24em', color: 'var(--gold)' }}>
            CHAPTER III · TOURNAMENT
          </p>

          <h1 style={{
            fontFamily: 'var(--serif)', fontWeight: 400,
            fontSize: 'clamp(30px, 7vw, 46px)', lineHeight: 1.04,
            letterSpacing: '-0.025em', margin: '0 0 28px', textAlign: 'center',
            color: 'var(--ink)',
          }}>
            What is the<br />
            <em style={{ fontWeight: 400, color: 'var(--gold)' }}>tournament code?</em>
          </h1>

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
                    className={`mr-code-box mr-code-box-gold ${ch ? 'mr-code-box-filled' : ''} ${isActive ? 'mr-code-box-active' : ''}`}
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
                setError(null)
              }}
              onKeyDown={e => e.key === 'Enter' && handleJoin()}
              aria-label="Tournament code"
              style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'text' }}
              autoComplete="off"
              autoFocus
            />
          </div>

          <p className="ar" style={{ fontSize: 12.5, color: 'var(--ink-3)', textAlign: 'center', marginBottom: 24 }}>
            اطلب كود البطولة المكوّن من 6 حروف من منظم البطولة
          </p>

          {error && (
            <div style={{
              border: '1px solid var(--alert)', background: 'color-mix(in srgb, var(--alert) 8%, var(--paper))',
              borderRadius: 'var(--r-sm)', padding: '10px 14px', marginBottom: 16,
            }}>
              <p className="ar" style={{ fontSize: 13, color: 'var(--alert)', margin: 0, textAlign: 'center' }}>{error}</p>
            </div>
          )}

          <button
            onClick={handleJoin}
            disabled={loading || code.trim().length !== 6}
            className="btn btn-solid btn-lg ar"
            style={{
              width: '100%', fontFamily: 'var(--arabic)', fontWeight: 600,
              cursor: loading || code.trim().length !== 6 ? 'not-allowed' : 'pointer',
              opacity: loading || code.trim().length !== 6 ? 0.42 : 1,
            }}
          >
            {loading ? 'جاري البحث…' : 'انضم للبطولة'}
          </button>

        </div>
      </main>

      <footer style={{ borderTop: '1px solid var(--rule)', padding: '14px 20px', display: 'flex', justifyContent: 'center' }}>
        <span className="folio">Player · Tournament</span>
      </footer>

    </div>
  )
}
