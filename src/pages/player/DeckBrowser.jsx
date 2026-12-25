import { duelService } from '../../services/gameService'
import { deckRepository } from '../../repositories/deckRepository'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { track } from '../../lib/analytics.js'
import { Search, X, Loader2, UserCheck, XCircle, BookOpen } from 'lucide-react'

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function configSummary(config) {
  if (!config) return 'إعدادات افتراضية'
  const parts = []
  if (config.questionCount) parts.push(`${config.questionCount} سؤال`)
  else parts.push('كل الأسئلة')
  if (config.shuffleQuestions || config.questionCount) parts.push('عشوائي')
  if (config.excludePlayed) parts.push('بدون تكرار')
  if (config.shuffleAnswers) parts.push('خلط إجابات')
  return parts.join(' · ')
}

/* ── Editorial Toggle ────────────────────────────────────────────────────── */
function Toggle({ value, onChange, disabled }) {
  return (
    <button
      dir="ltr"
      type="button"
      onClick={() => !disabled && onChange(!value)}
      disabled={disabled}
      style={{
        position: 'relative', display: 'inline-flex', height: 24, width: 44,
        alignItems: 'center', borderRadius: 'var(--r-full)',
        background: value ? 'var(--ink)' : 'var(--rule)',
        border: `1px solid ${value ? 'var(--ink)' : 'var(--rule)'}`,
        transition: 'all 200ms var(--ease-out)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1, flexShrink: 0,
      }}
    >
      <span style={{
        display: 'inline-block', width: 16, height: 16, borderRadius: '50%',
        background: 'var(--paper)', boxShadow: 'var(--shadow-1)',
        transition: 'transform 200ms var(--ease-out)',
        transform: value ? 'translateX(22px)' : 'translateX(3px)',
      }} />
    </button>
  )
}

/* ── Bottom Sheet ────────────────────────────────────────────────────────── */
function BottomSheet({ deck, config, onConfigChange, onClose, session, navigate }) {
  const uid    = session?.uid
  const deckId = deck.id
  const maxQ   = deck.question_count || 0
  const countOptions = [null, 5, 10, 15, 20, 25, 30].filter(n => n === null || n < maxQ)
  const safeCount    = config.questionCount && config.questionCount >= maxQ ? null : config.questionCount

  const [waitingGames, setWaitingGames] = useState([])
  const [myQueueEntry, setMyQueueEntry] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  useEffect(()=>{if(!deckId||!uid)return;return duelService.watchQueue(deckId,items=>{setWaitingGames(items.filter(e=>(e.creator_uid||e.uid)!==uid));setMyQueueEntry(items.find(e=>(e.creator_uid||e.uid)===uid)||null)},error=>setError(error.message))},[deckId,uid])

  const isInQueue = !!myQueueEntry

  const handleCreate=async()=>{if(loading)return;setLoading(true);setError(null);try{const duel=await duelService.create(deckId,{...config,questionCount:config.questionCount||maxQ});track('duel_created');localStorage.setItem('activeDuelId',duel.id);navigate(`/duel/lobby/${duel.id}`)}catch(error){setError(error.message);setLoading(false)}}

  const handleJoin=async waiting=>{if(loading||isInQueue)return;setLoading(true);setError(null);try{const id=waiting.duel_id||waiting.id;await duelService.join(id);track('duel_joined');localStorage.setItem('activeDuelId',id);navigate(`/duel/game/${id}`)}catch(error){setError(error.message);setLoading(false)}}

  const handleCancel=async()=>{if(!myQueueEntry||loading)return;setLoading(true);try{await duelService.cancel(myQueueEntry.duel_id||myQueueEntry.id);setMyQueueEntry(null)}catch(error){setError(error.message)}finally{setLoading(false)}}

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
      <div
        style={{ position: 'absolute', inset: 0, background: 'rgba(20,18,14,0.55)', backdropFilter: 'blur(3px)' }}
        onClick={!isInQueue && !loading ? onClose : undefined}
      />

      <div style={{
        position: 'relative', width: '100%', maxWidth: 620,
        background: 'var(--paper)', borderTop: '3px double var(--rule-strong)',
        borderLeft: '1px solid var(--rule)', borderRight: '1px solid var(--rule)',
        maxHeight: '88svh', overflowY: 'auto', boxShadow: 'var(--shadow-3)',
        animation: 'mr-slide-up 260ms var(--ease-out) both',
      }} dir="rtl">
        <style>{`@keyframes mr-slide-up { from{transform:translateY(100%);opacity:0} to{transform:translateY(0);opacity:1} }`}</style>

        <div style={{ padding: '18px 22px 0' }}>
          <div style={{ width: 38, height: 3, background: 'var(--rule)', borderRadius: 2, margin: '0 auto 18px' }} />

          <div style={{ borderBottom: '1px solid var(--rule)', paddingBottom: 16, marginBottom: 16 }}>
            <h3 dir="auto" style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, margin: 0, color: 'var(--ink)' }}>{deck.title}</h3>
            <p className="ar" style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: '6px 0 0' }}>
              {deck.question_count || 0} سؤال{deck.hostName ? ` · ${deck.hostName}` : ''}
            </p>
            {deck.tags?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {deck.tags.map(tag => (
                  <span key={tag} className="tag tag-ghost" style={{ fontSize: 10 }}>{tag}</span>
                ))}
              </div>
            )}
          </div>

          <div style={{ opacity: isInQueue ? 0.45 : 1, pointerEvents: isInQueue ? 'none' : 'auto', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span className="folio">إعدادات الدويل</span>
              {isInQueue && <span className="tag tag-gold" style={{ fontSize: 10 }}>مقفل</span>}
            </div>

            {countOptions.length > 1 && (
              <div style={{ marginBottom: 16 }}>
                <p className="folio" style={{ marginBottom: 8 }}>عدد الأسئلة</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {countOptions.map(n => (
                    <button
                      key={n ?? 'all'}
                      onClick={() => onConfigChange({ ...config, questionCount: n })}
                      style={{
                        minHeight: 36, padding: '6px 12px', fontFamily: 'var(--mono)', fontSize: 11,
                        border: '1px solid', borderRadius: 'var(--r-xs)',
                        background: safeCount === n ? 'var(--ink)' : 'var(--paper-2)',
                        color:      safeCount === n ? 'var(--paper)' : 'var(--ink-2)',
                        borderColor: safeCount === n ? 'var(--ink)' : 'var(--rule)',
                        cursor: 'pointer', transition: 'all 120ms',
                      }}
                    >{n === null ? `الكل (${maxQ})` : n}</button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { label: 'ترتيب عشوائي للأسئلة', key: 'shuffleQuestions', disabled: !!safeCount, value: config.shuffleQuestions || !!safeCount },
                { label: 'ترتيب عشوائي للإجابات', key: 'shuffleAnswers', disabled: false, value: config.shuffleAnswers },
                { label: 'تخطي الأسئلة المحلولة سابقاً', key: 'excludePlayed', disabled: false, value: config.excludePlayed, sub: 'من أي جهاز · للاعبَين معاً' },
              ].map(opt => (
                <div key={opt.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <span className="ar" style={{ fontSize: 14, color: 'var(--ink)' }}>{opt.label}</span>
                    {opt.sub && <p className="folio" style={{ marginTop: 2 }}>{opt.sub}</p>}
                  </div>
                  <Toggle
                    value={opt.value}
                    onChange={v => onConfigChange({ ...config, [opt.key]: v })}
                    disabled={opt.disabled}
                  />
                </div>
              ))}
            </div>
          </div>

          {waitingGames.length > 0 && (
            <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 14, marginBottom: 16 }}>
              <span className="folio" style={{ marginBottom: 10, display: 'block' }}>منتظرون الآن ({waitingGames.length})</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {waitingGames.map(game => (
                  <div key={game.uid} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    border: '1px solid var(--rule)', borderRadius: 'var(--r-sm)', padding: '10px 12px',
                    background: 'var(--paper-2)',
                  }}>
                    <button
                      onClick={() => navigate(`/player/profile/${game.uid}`)}
                      style={{ flexShrink: 0, background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                    >
                      {game.avatar_url ? (
                        <img src={game.avatar_url} alt="" style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--rule)' }} />
                      ) : (
                        <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--paper-3)', border: '1px solid var(--rule)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--serif)', fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>
                          {(game.nickname || '?')[0]}
                        </div>
                      )}
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontFamily: 'var(--serif)', fontSize: 15, fontWeight: 500, color: 'var(--ink)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{game.nickname || 'لاعب'}</p>
                      <p className="folio" style={{ marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{configSummary(game.config)}</p>
                    </div>
                    <button
                      onClick={() => handleJoin(game)}
                      disabled={loading || isInQueue}
                      className="btn btn-solid btn-sm ar"
                      style={{
                        flexShrink: 0, fontFamily: 'var(--arabic)',
                        opacity: loading || isInQueue ? 0.4 : 1,
                        cursor: loading || isInQueue ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <UserCheck size={13} /> انضم
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div style={{ border: '1px solid var(--alert)', background: 'color-mix(in srgb, var(--alert) 8%, transparent)', padding: '10px 14px', marginBottom: 12, borderRadius: 'var(--r-sm)' }}>
              <p className="ar" style={{ fontSize: 13, color: 'var(--alert)', margin: 0 }}>{error}</p>
            </div>
          )}
        </div>

        <div style={{ padding: '14px 22px 26px', borderTop: '1px solid var(--rule)', background: 'var(--paper)', position: 'sticky', bottom: 0 }}>
          {isInQueue ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '12px 0', border: '1px solid var(--rule)', borderRadius: 'var(--r-sm)', background: 'var(--paper-2)' }}>
                <Loader2 size={15} style={{ animation: 'mr-spin 1.2s linear infinite', color: 'var(--ink-3)' }} />
                <span className="ar" style={{ fontSize: 13, color: 'var(--ink-2)' }}>في انتظار خصم...</span>
              </div>
              <button
                onClick={handleCancel}
                disabled={loading}
                className="btn ar"
                style={{
                  width: '100%', borderColor: 'var(--alert)', color: 'var(--alert)',
                  background: 'color-mix(in srgb, var(--alert) 8%, transparent)',
                  fontFamily: 'var(--arabic)', opacity: loading ? 0.5 : 1,
                }}
              >
                <XCircle size={15} /> إلغاء الانتظار
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                onClick={handleCreate}
                disabled={loading}
                className="btn btn-burgundy btn-lg ar"
                style={{ width: '100%', fontFamily: 'var(--arabic)', opacity: loading ? 0.5 : 1 }}
              >
                {loading ? <><Loader2 size={16} style={{ animation: 'mr-spin 1.2s linear infinite' }} /> جاري الإنشاء...</> : '+ إنشاء دويل جديد'}
              </button>
              <button
                onClick={!loading ? onClose : undefined}
                disabled={loading}
                className="btn btn-soft btn-sm ar"
                style={{ width: '100%', fontFamily: 'var(--arabic)' }}
              >
                إلغاء
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── Main Component ──────────────────────────────────────────────────────── */
export default function DeckBrowser() {
  const { session, profile } = useAuth()
  const navigate = useNavigate()

  const [decks,        setDecks]        = useState([])
  const [loading,      setLoading]      = useState(true)
  const [search,       setSearch]       = useState('')
  const [activeTag,    setActiveTag]    = useState(null)
  const [selectedDeck, setSelectedDeck] = useState(null)
  const [error,        setError]        = useState(null)
  const [duelConfig,   setDuelConfig]   = useState({
    questionCount: null, shuffleQuestions: true, shuffleAnswers: false, excludePlayed: false,
  })

  useEffect(()=>{let active=true;deckRepository.list('global').then(items=>{if(active)setDecks(items)}).catch(()=>{if(active)setError('فشل تحميل بنوك الأسئلة')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[])

  const allTags  = [...new Set(decks.flatMap(d => d.tags || []))]
  const filtered = decks.filter(d => {
    const matchSearch = !search || d.title?.toLowerCase().includes(search.toLowerCase())
    const matchTag    = !activeTag || (d.tags || []).includes(activeTag)
    return matchSearch && matchTag
  })

  return (
    <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column' }}>

      {/* ── Masthead ───────────────────────────────────────────────────── */}
      <header className="mr-masthead">
        <button
          onClick={() => navigate('/player/dashboard')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: 'var(--ink-3)', padding: '6px 0',
          }}
        >← Back</button>

        <svg width={30} height={30} viewBox="0 0 100 100" fill="none" aria-label="Med Royale">
          <circle cx="50" cy="50" r="46" stroke="var(--ink)" strokeWidth="1.5" />
          <circle cx="50" cy="50" r="40" stroke="var(--ink)" strokeWidth="0.75" opacity="0.4" />
          <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
            fontFamily="Fraunces, Georgia, serif" fontSize="28" fontWeight="500" fill="var(--ink)">MR</text>
        </svg>

        <span className="folio">Decks · Duel</span>
      </header>

      <main className="mr-container" style={{ flex: 1, paddingTop: 'clamp(24px, 4vw, 40px)', paddingBottom: 64, display: 'flex', flexDirection: 'column', gap: 22 }}>

        {/* Headline */}
        <section className="mr-fade-up" style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14,
          paddingBottom: 18, borderBottom: '2px solid var(--rule-strong)',
        }}>
          <div>
            <p className="folio" style={{ marginBottom: 8, color: 'var(--burgundy)' }}>THE DECKS</p>
            <h1 style={{
              fontFamily: 'var(--serif)', fontWeight: 400,
              fontSize: 'clamp(28px, 5vw, 46px)', lineHeight: 1.04,
              letterSpacing: '-0.02em', margin: 0, color: 'var(--ink)',
            }}>
              Choose a deck, <em style={{ fontWeight: 400, color: 'var(--burgundy)' }}>start a duel.</em>
            </h1>
          </div>
          {!loading && (
            <span className="folio" style={{ color: 'var(--ink-3)' }}>
              {filtered.length} / {decks.length} DECKS
            </span>
          )}
        </section>

        {/* Search + Tag Filter Bar */}
        <section className="mr-fade-up mr-fade-up-1" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-3)', pointerEvents: 'none' }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="ابحث عن بنك أسئلة..."
              dir="rtl"
              style={{
                width: '100%', boxSizing: 'border-box', minHeight: 44,
                border: '1px solid var(--rule)', borderBottom: '2px solid var(--ink)',
                borderRadius: 'var(--r-sm)', background: 'var(--paper-2)',
                color: 'var(--ink)', fontFamily: 'var(--arabic)', fontSize: 14.5,
                padding: '10px 40px 10px 36px', outline: 'none',
              }}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                aria-label="مسح البحث"
                style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', padding: 4 }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {allTags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button
                onClick={() => setActiveTag(null)}
                style={{
                  minHeight: 32, padding: '4px 12px', fontFamily: 'var(--arabic)', fontSize: 12, fontWeight: 500,
                  border: '1px solid', borderRadius: 'var(--r-xs)', cursor: 'pointer',
                  background: !activeTag ? 'var(--ink)' : 'var(--paper-2)',
                  color:      !activeTag ? 'var(--paper)' : 'var(--ink-2)',
                  borderColor: !activeTag ? 'var(--ink)' : 'var(--rule)',
                  transition: 'all 120ms',
                }}
              >الكل</button>
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => setActiveTag(prev => prev === tag ? null : tag)}
                  style={{
                    minHeight: 32, padding: '4px 12px', fontFamily: 'var(--mono)', fontSize: 10,
                    letterSpacing: '0.08em', textTransform: 'uppercase',
                    border: '1px solid', borderRadius: 'var(--r-xs)', cursor: 'pointer',
                    background: activeTag === tag ? 'var(--ink)' : 'var(--paper-2)',
                    color:      activeTag === tag ? 'var(--paper)' : 'var(--ink-2)',
                    borderColor: activeTag === tag ? 'var(--ink)' : 'var(--rule)',
                    transition: 'all 120ms',
                  }}
                >{tag}</button>
              ))}
            </div>
          )}
        </section>

        {/* Error */}
        {error && (
          <div style={{ padding: '12px 16px', border: '1px solid var(--alert)', borderRadius: 'var(--r-sm)', background: 'color-mix(in srgb, var(--alert) 8%, transparent)' }}>
            <p className="ar" style={{ fontSize: 13.5, color: 'var(--alert)', margin: 0 }}>{error}</p>
          </div>
        )}

        {/* Deck Card Grid */}
        <section className="mr-fade-up mr-fade-up-2">
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 20px', gap: 12, color: 'var(--ink-3)' }}>
              <span style={{ display: 'inline-block', width: 22, height: 22, border: '2px solid var(--rule)', borderTopColor: 'var(--ink)', borderRadius: '50%', animation: 'mr-spin 1.1s linear infinite' }} />
              <span className="folio">جاري التحميل...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              padding: '64px 20px', gap: 8, color: 'var(--ink-3)',
              border: '1px dashed var(--rule)', borderRadius: 'var(--r-sm)', background: 'var(--paper-2)',
            }}>
              <p style={{ fontFamily: 'var(--serif)', fontSize: 22, fontStyle: 'italic', margin: 0 }}>No decks found.</p>
              <p className="ar" style={{ fontSize: 13, margin: 0 }}>جرّب كلمة بحث أخرى أو امسح الفلتر</p>
            </div>
          ) : (
            <div className="mr-deck-grid">
              {filtered.map((deck) => (
                <button
                  key={deck.id}
                  onClick={() => setSelectedDeck(deck)}
                  className="mr-deck-card"
                >
                  <div style={{ width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 8 }}>
                      <span className="folio" style={{ color: 'var(--burgundy)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <BookOpen size={12} />
                        {deck.question_count || 0} Qs
                      </span>
                      <span className="folio" style={{ color: 'var(--ink-4)' }}>DUEL →</span>
                    </div>

                    <h3 dir="auto" style={{
                      fontFamily: 'var(--serif)', fontSize: 19, fontWeight: 500,
                      margin: '0 0 6px', color: 'var(--ink)', lineHeight: 1.32,
                    }}>
                      {deck.title}
                    </h3>
                    {deck.hostName && (
                      <p className="ar" style={{ fontSize: 12, color: 'var(--ink-3)', margin: 0 }}>
                        {deck.hostName}
                      </p>
                    )}
                  </div>

                  {deck.tags?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, paddingTop: 12, borderTop: '1px solid var(--rule)', width: '100%' }}>
                      {deck.tags.slice(0, 4).map(tag => (
                        <span key={tag} className="tag tag-ghost" style={{ fontSize: 9.5, padding: '3px 8px' }}>{tag}</span>
                      ))}
                      {deck.tags.length > 4 && (
                        <span className="folio" style={{ alignSelf: 'center' }}>+{deck.tags.length - 4}</span>
                      )}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>

      </main>

      {selectedDeck && (
        <BottomSheet
          deck={selectedDeck}
          config={duelConfig}
          onConfigChange={setDuelConfig}
          onClose={() => setSelectedDeck(null)}
          profile={profile}
          session={session}
          navigate={navigate}
        />
      )}

      <footer className="mr-footer-safe" style={{
        borderTop: '1px solid var(--rule)', padding: '14px clamp(16px, 3vw, 36px)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <button
          onClick={() => navigate('/player/dashboard')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)' }}
        >← Dashboard</button>
        <span className="folio">Player · Decks</span>
      </footer>

    </div>
  )
}
