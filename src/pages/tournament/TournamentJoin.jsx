import { tournamentService } from '../../services/tournamentService'
import { useState, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Trophy } from 'lucide-react'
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

  if (success) {
    return (
      <div className="ar" dir="rtl" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column', fontFamily: 'var(--arabic)' }}>
        <header className="mr-masthead">
          <span style={{ fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 800 }}>Med Royale</span>
          <span className="tag tag-gold">تم التسجيل</span>
        </header>

        <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px 96px' }}>
          <div className="card mr-fade-up" style={{ width: '100%', maxWidth: 420, padding: '34px 26px', textAlign: 'center', boxShadow: 'var(--shadow-2)' }}>
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              background: 'color-mix(in srgb, var(--gold) 15%, transparent)',
              color: 'var(--gold)', margin: '0 auto 14px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Trophy size={26} />
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 8px' }}>تم تسجيلك بنجاح!</h1>
            <p style={{ fontSize: 14, color: 'var(--ink-2)', margin: '0 0 22px', lineHeight: 1.7 }}>
              أنت الآن ضمن المشاركين في بطولة <strong>{tournamentTitle}</strong>. انتظر بدء المرحلة الأولى.
            </p>
            <button onClick={() => navigate(`/tournament/${tournamentId}/wait`)} className="btn btn-burgundy btn-lg" style={{ width: '100%' }}>
              انتقل لصفحة الانتظار
            </button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="ar" dir="rtl" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column', fontFamily: 'var(--arabic)' }}>
      <header className="mr-masthead">
        <button
          onClick={() => navigate('/player/dashboard')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontFamily: 'var(--arabic)', fontSize: 13.5, fontWeight: 600, color: 'var(--ink-2)', padding: '6px 0',
          }}
        >
          <ArrowRight size={16} /> الرئيسية
        </button>

        <span style={{ fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 800 }}>Med Royale</span>
        <span className="tag tag-gold">بطولة</span>
      </header>

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 16px 96px' }}>
        <div className="card mr-fade-up" style={{
          width: '100%', maxWidth: 440,
          padding: 'clamp(26px, 5vw, 36px) clamp(18px, 4vw, 30px)',
          boxShadow: 'var(--shadow-2)',
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: 'var(--r-md)',
            background: 'color-mix(in srgb, var(--gold) 14%, transparent)',
            color: 'var(--gold)', margin: '0 auto 14px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Trophy size={22} />
          </div>

          <h1 style={{ fontSize: 'clamp(24px, 5vw, 30px)', fontWeight: 800, margin: '0 0 6px', textAlign: 'center' }}>
            أدخل كود البطولة
          </h1>
          <p style={{ fontSize: 13.5, color: 'var(--ink-3)', textAlign: 'center', margin: '0 0 24px' }}>
            اطلب كود البطولة المكوّن من 6 حروف من منظّم البطولة
          </p>

          <div dir="ltr" style={{ position: 'relative', marginBottom: 18, cursor: 'text' }} onClick={() => inputRef.current?.focus()}>
            <div className="mr-code-row">
              {[0, 1, 2, null, 3, 4, 5].map((charIdx, i) => {
                if (charIdx === null) return (
                  <div key="sep" style={{ width: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--mono)', fontSize: 16, color: 'var(--ink-4)' }}>–</div>
                )
                const ch = code[charIdx] || ''
                const isActive = focused && charIdx === activeIdx
                return (
                  <div key={i} className={`mr-code-box mr-code-box-gold ${ch ? 'mr-code-box-filled' : ''} ${isActive ? 'mr-code-box-active' : ''}`}>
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
              aria-label="كود البطولة"
              style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'text' }}
              autoComplete="off"
              autoFocus
            />
          </div>

          {error && (
            <div style={{
              border: '1px solid var(--alert)', background: 'color-mix(in srgb, var(--alert) 8%, var(--paper-2))',
              borderRadius: 'var(--r-sm)', padding: '10px 14px', marginBottom: 16,
            }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--alert)', margin: 0, textAlign: 'center' }}>{error}</p>
            </div>
          )}

          <button
            onClick={handleJoin}
            disabled={loading || code.trim().length !== 6}
            className="btn btn-lg"
            style={{
              width: '100%', background: 'var(--gold)', color: '#FFFFFF',
              cursor: loading || code.trim().length !== 6 ? 'not-allowed' : 'pointer',
              opacity: loading || code.trim().length !== 6 ? 0.45 : 1,
            }}
          >
            {loading ? 'جاري البحث…' : 'انضم للبطولة'}
          </button>
        </div>
      </main>
    </div>
  )
}
