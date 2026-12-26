import { duelService, roomService } from '../../services/gameService'
import { tournamentService } from '../../services/tournamentService'
import { profileRepository } from '../../repositories/profileRepository'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { RotateCcw, Trophy, Zap, X, Bell, CheckCheck, Users, Swords, User, ArrowLeft, LogOut, Hash } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useAuthStore } from '../../stores/authStore'
import { getActiveTournamentIds, removeActiveTournamentId, addActiveTournamentId } from '../../utils/activeTournament'

function BrandMark() {
  return (
    <Link to="/player/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'var(--ink)' }}>
      <div style={{
        width: 34, height: 34, borderRadius: 'var(--r-sm)',
        background: 'var(--burgundy)', color: '#FFFFFF',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--serif)', fontWeight: 800, fontSize: 14, flexShrink: 0,
      }}>
        MR
      </div>
      <span style={{ fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 800, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
        Med Royale
      </span>
    </Link>
  )
}

function NotificationPanel({ notifications, uid, onClose, onMarkAllRead }) {
  return createPortal(
    <>
      <div className="fixed inset-0 z-[49998]" onClick={onClose} />
      <div dir="rtl" style={{
        position: 'fixed', top: 64, left: 16, width: 'min(330px, calc(100vw - 24px))',
        background: 'var(--paper-2)', border: '1px solid var(--rule)',
        borderRadius: 'var(--r-md)', boxShadow: 'var(--shadow-3)',
        zIndex: 49999, overflow: 'hidden', fontFamily: 'var(--arabic)',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 16px', borderBottom: '1px solid var(--rule)',
        }}>
          <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)' }}>الإشعارات</span>
          <button onClick={onClose} aria-label="إغلاق الإشعارات" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', padding: 4, display: 'flex' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ maxHeight: 340, overflowY: 'auto' }}>
          {notifications.length === 0 ? (
            <p style={{ color: 'var(--ink-4)', fontSize: 13.5, textAlign: 'center', padding: '32px 16px' }}>لا توجد إشعارات حالياً</p>
          ) : notifications.map(n => (
            <div key={n.id} style={{
              padding: '12px 16px', borderBottom: '1px solid var(--rule)',
              background: !n.read ? 'color-mix(in srgb, var(--burgundy) 5%, var(--paper-2))' : 'transparent',
            }}>
              {n.type === 'game_finished' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {!n.read && <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--burgundy)', flexShrink: 0 }} />}
                    <Trophy size={13} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                    <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink)' }}>{n.room_title}</span>
                  </div>
                  <p style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>
                    مركزك: <strong style={{ color: 'var(--ink)' }}>#{n.my_rank}</strong>
                    {' '}· نقاطك: <strong style={{ color: 'var(--burgundy)' }}>{n.my_score}</strong>
                    {' '}من {n.total_players}
                  </p>
                  {n.full_leaderboard?.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
                      {n.full_leaderboard.slice(0, 5).map(p => (
                        <div key={p.user_id} style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          fontSize: 11.5, padding: '3px 6px', borderRadius: 'var(--r-xs)',
                          background: p.user_id === uid ? 'color-mix(in srgb, var(--burgundy) 10%, transparent)' : 'transparent',
                          color: p.user_id === uid ? 'var(--burgundy)' : 'var(--ink-3)',
                        }}>
                          <span style={{ fontFamily: 'var(--mono)' }}>#{p.rank}</span>
                          <span style={{ flex: 1, margin: '0 8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.nickname}</span>
                          <span style={{ fontFamily: 'var(--mono)', fontWeight: 700 }}>{p.score}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {notifications.length > 0 && (
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--rule)', background: 'var(--paper)' }}>
            <button onClick={onMarkAllRead} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              width: '100%', background: 'none', border: 'none', cursor: 'pointer',
              fontSize: 12.5, fontWeight: 600, color: 'var(--ink-2)', fontFamily: 'var(--arabic)',
            }}>
              <CheckCheck size={14} /> تحديد الكل كمقروء
            </button>
          </div>
        )}
      </div>
    </>,
    document.body
  )
}

const TOURNAMENT_STATUS_AR = {
  registration: 'التسجيل مفتوح — انتظر البدء',
  ffa:          'التصفيات شغالة الآن — ادخل فوراً',
  transition:   'جاري تجهيز شجرة النهائيات…',
  bracket:      'مرحلة خروج المغلوب',
  finished:     'انتهت البطولة',
}

export default function PlayerDashboard() {
  const { profile, session } = useAuth()
  const navigate = useNavigate()
  const uid = session?.uid

  const [activeDuel,           setActiveDuel]           = useState(null)
  const [activeTournament,     setActiveTournament]     = useState(null)
  const [tournamentEliminated, setTournamentEliminated] = useState(false)
  const [notifications,        setNotifications]        = useState([])
  const [showNotifications,    setShowNotifications]    = useState(false)
  const [quickCode, setQuickCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState(null)

  const markAllRead = async () => {
    await Promise.all(notifications.filter(n => !n.read).map(n => profileRepository.markRead(n.id)))
  }

  useEffect(() => {
    const id = localStorage.getItem('activeDuelId')
    if (!id || !uid) return
    let active = true
    duelService.get(id).then(data => {
      if (!active) return
      if (data.status !== 'finished' && data.players?.[uid]) setActiveDuel({ id, ...data })
      else localStorage.removeItem('activeDuelId')
    }).catch(() => {})
    return () => { active = false }
  }, [uid])

  useEffect(() => {
    if (!uid) return
    const states = new Map()
    const update = () => {
      const values = [...states.values()].sort((a, b) => (b.created_at || 0) - (a.created_at || 0))
      setActiveTournament(values.find(t => ['registration', 'ffa', 'transition', 'bracket'].includes(t.status)) || values[0] || null)
    }
    const close = getActiveTournamentIds().map(id => tournamentService.watch(id, data => {
      states.set(id, { id, ...data.tournament })
      update()
    }))
    return () => close.forEach(fn => fn())
  }, [uid])

  useEffect(() => {
    if (!activeTournament || !uid) return
    let active = true
    tournamentService.get(activeTournament.id).then(data => {
      if (active) setTournamentEliminated(data.ffa_results?.find(r => r.uid === uid)?.advanced === false)
    }).catch(() => {})
    return () => { active = false }
  }, [activeTournament?.id, activeTournament?.status, uid])

  useEffect(() => {
    if (!session) return
    return profileRepository.watchNotifications(session.authUserId, setNotifications)
  }, [session])

  const handleQuickJoin = async (e) => {
    e.preventDefault()
    const clean = quickCode.trim().toUpperCase()
    if (clean.length !== 6) {
      navigate('/player/join')
      return
    }
    setJoining(true)
    setJoinError(null)
    try {
      const preview = await roomService.preview(clean)
      if (preview.status === 'tournament') {
        const joined = await tournamentService.join(clean)
        const tid = joined.id || joined.tournament_id
        addActiveTournamentId(tid)
        navigate(`/tournament/${tid}/wait`)
        return
      }
      const result = await roomService.join(clean)
      if (result.tournament_id) {
        addActiveTournamentId(result.tournament_id)
        navigate(`/tournament/${result.tournament_id}/wait`)
      } else {
        navigate(`/player/${['active', 'approved'].includes(result.status) ? 'game' : 'waiting'}/${result.id}`)
      }
    } catch (err) {
      setJoinError(err.message || 'تأكد من الكود وحاول مرة تانية')
    } finally {
      setJoining(false)
    }
  }

  const tournamentDest = activeTournament
    ? activeTournament.status === 'ffa' && activeTournament.ffa_room_id && !tournamentEliminated
      ? `/player/game/${activeTournament.ffa_room_id}`
      : (tournamentEliminated || activeTournament.status === 'finished')
        ? `/tournament/${activeTournament.id}/live`
        : `/tournament/${activeTournament.id}/wait`
    : null

  const rejoinPath = activeDuel
    ? activeDuel.status === 'waiting' ? `/duel/lobby/${activeDuel.id}` : `/duel/game/${activeDuel.id}`
    : null

  const unreadCount      = notifications.filter(n => !n.read).length
  const firstName        = profile?.display_name?.split(' ')[0] || 'دكتور'
  const showTournament   = Boolean(activeTournament && tournamentDest)
  const showDuelRejoin   = Boolean(activeDuel && rejoinPath)
  const hasActiveBanners = showTournament || showDuelRejoin

  return (
    <div className="ar" dir="rtl" style={{
      minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)',
      display: 'flex', flexDirection: 'column', fontFamily: 'var(--arabic)',
    }}>

      {/* Sticky App Header */}
      <header className="mr-masthead">
        <BrandMark />

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={() => { setShowNotifications(v => !v); if (!showNotifications) markAllRead() }}
            aria-label="الإشعارات"
            style={{
              position: 'relative', background: 'var(--paper-3)', border: '1px solid var(--rule)',
              borderRadius: 'var(--r-sm)', width: 38, height: 38, cursor: 'pointer', color: 'var(--ink-2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: -4, left: -4,
                minWidth: 18, height: 18, padding: '0 4px', borderRadius: '999px',
                background: 'var(--burgundy)', color: '#FFFFFF',
                fontSize: 9.5, fontFamily: 'var(--mono)', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{unreadCount}</span>
            )}
          </button>

          <Link to="/player/profile" aria-label="حسابي" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none',
            padding: '3px 10px 3px 4px', borderRadius: 'var(--r-full)',
            border: '1px solid var(--rule)', background: 'var(--paper-3)', color: 'var(--ink)',
          }}>
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--ink)', color: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>
                {firstName.slice(0, 1)}
              </div>
            )}
            <span className="mr-masthead-side" style={{ fontSize: 12.5, fontWeight: 600 }}>{firstName}</span>
          </Link>
        </div>
      </header>

      {showNotifications && (
        <NotificationPanel
          notifications={notifications}
          uid={uid}
          onClose={() => setShowNotifications(false)}
          onMarkAllRead={markAllRead}
        />
      )}

      <main className="mr-container" style={{
        flex: 1, maxWidth: 940,
        paddingTop: 'clamp(24px, 4vw, 40px)',
        paddingBottom: 112,
        display: 'flex', flexDirection: 'column', gap: 22,
      }}>

        {/* Greeting */}
        <section className="mr-fade-up" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 'clamp(24px, 4.2vw, 34px)', fontWeight: 800, margin: 0, color: 'var(--ink)', lineHeight: 1.25 }}>
              أهلاً يا <span style={{ color: 'var(--burgundy)' }}>{firstName}</span>
            </h1>
            <p style={{ fontSize: 14, color: 'var(--ink-3)', margin: '4px 0 0' }}>
              جاهز للتحدي؟ ادخل كود الغرفة أو اختار نمط اللعب.
            </p>
          </div>
          <Link to="/player/profile" className="btn btn-soft btn-sm">
            <User size={14} /> حسابي
          </Link>
        </section>

        {/* Active Live Banners */}
        {hasActiveBanners && (
          <section className="mr-fade-up mr-fade-up-1" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {showTournament && (
              <div className="card" style={{
                borderColor: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)',
                padding: '14px 16px',
                background: activeTournament.status === 'ffa' && !tournamentEliminated
                  ? 'color-mix(in srgb, var(--gold) 8%, var(--paper-2))'
                  : 'color-mix(in srgb, var(--burgundy) 7%, var(--paper-2))',
                display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 200px' }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 'var(--r-sm)', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)',
                    color: '#FFFFFF',
                  }}>
                    {activeTournament.status === 'ffa' && !tournamentEliminated ? <Zap size={17} /> : <Trophy size={17} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)', margin: 0 }}>{activeTournament.title}</p>
                    <p style={{ fontSize: 12, margin: '2px 0 0', color: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)', fontWeight: 600 }}>
                      {tournamentEliminated && activeTournament.status !== 'finished'
                        ? 'خرجت من البطولة'
                        : (TOURNAMENT_STATUS_AR[activeTournament.status] || activeTournament.status)}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    onClick={() => navigate(tournamentDest)}
                    className="btn btn-sm"
                    style={{
                      background: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)',
                      color: '#FFFFFF', fontWeight: 700,
                    }}
                  >
                    {activeTournament.status === 'finished' ? 'النتيجة النهائية' : tournamentEliminated ? 'شجرة البطولة' : 'متابعة البطولة'}
                  </button>
                  {activeTournament.status === 'finished' && (
                    <button onClick={() => { removeActiveTournamentId(activeTournament?.id); setActiveTournament(null) }} aria-label="إغلاق" style={{ background: 'none', border: '1px solid var(--rule)', borderRadius: 'var(--r-sm)', width: 34, height: 34, cursor: 'pointer', color: 'var(--ink-3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            )}

            {showDuelRejoin && (
              <button
                onClick={() => navigate(rejoinPath)}
                className="card"
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                  borderColor: 'var(--gold)',
                  background: 'color-mix(in srgb, var(--gold) 8%, var(--paper-2))',
                  padding: '14px 16px', cursor: 'pointer', textAlign: 'right',
                }}
              >
                <RotateCcw size={17} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)', margin: 0 }}>عندك تحدي شغال دلوقتي</p>
                  <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '2px 0 0' }}>{activeDuel.deck_title}</p>
                </div>
                <span className="tag tag-gold">ارجع للتحدي</span>
              </button>
            )}
          </section>
        )}

        {/* Primary Quick-Join Hero Card */}
        <section className="mr-fade-up mr-fade-up-1" style={{
          background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
          color: '#F8FAFC',
          borderRadius: 'var(--r-lg)',
          padding: 'clamp(22px, 3.5vw, 30px)',
          boxShadow: 'var(--shadow-2)',
          display: 'flex', flexDirection: 'column', gap: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 'var(--r-sm)',
              background: 'rgba(255,255,255,0.12)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <Hash size={21} style={{ color: '#FFFFFF' }} />
            </div>
            <div>
              <h2 style={{ fontSize: 19, fontWeight: 700, margin: 0, color: '#FFFFFF' }}>انضم لغرفة أو بطولة</h2>
              <p style={{ fontSize: 13, color: 'rgba(248,250,252,0.78)', margin: '2px 0 0' }}>
                اكتب الكود المكوّن من 6 حروف وادخل فوراً
              </p>
            </div>
          </div>

          <form onSubmit={handleQuickJoin} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <input
              type="text"
              dir="ltr"
              maxLength={6}
              value={quickCode}
              onChange={(e) => {
                setQuickCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())
                setJoinError(null)
              }}
              placeholder="ROOM62"
              aria-label="كود الغرفة"
              style={{
                flex: '1 1 200px', minHeight: 50,
                padding: '10px 16px',
                fontFamily: 'var(--mono)', fontSize: 18, fontWeight: 700, letterSpacing: '0.22em',
                textAlign: 'center', textTransform: 'uppercase',
                background: '#FFFFFF', color: '#0F172A',
                border: '2px solid transparent', borderRadius: 'var(--r-sm)', outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={joining}
              className="btn btn-burgundy btn-lg"
              style={{ flex: '1 1 160px', maxWidth: 220 }}
            >
              {joining ? 'جاري الدخول…' : quickCode.length === 6 ? 'ادخل الآن' : 'شاشة الكود'}
              <ArrowLeft size={16} />
            </button>
          </form>

          {joinError && (
            <p role="alert" style={{ fontSize: 13, fontWeight: 600, color: '#FCA5A5', margin: 0 }}>{joinError}</p>
          )}
        </section>

        {/* Action Cards Grid */}
        <section className="mr-fade-up mr-fade-up-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 16 }}>
          <Link to="/player/decks" className="card" style={{
            padding: 22, textDecoration: 'none', color: 'var(--ink)',
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18,
            transition: 'border-color 160ms var(--ease-out), transform 160ms var(--ease-out)',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 'var(--r-sm)',
                background: 'color-mix(in srgb, var(--burgundy) 12%, transparent)',
                color: 'var(--burgundy)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Swords size={21} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>تحدي 1v1 مع زميلك</h3>
              <p style={{ fontSize: 13.5, color: 'var(--ink-3)', lineHeight: 1.65, margin: 0 }}>
                تصفّح بنوك الأسئلة المتاحة وابدأ مباراة ثنائية سريعة.
              </p>
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--burgundy)' }}>
              تصفّح البنوك <ArrowLeft size={15} />
            </span>
          </Link>

          <Link to="/tournament/join" className="card" style={{
            padding: 22, textDecoration: 'none', color: 'var(--ink)',
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18,
            transition: 'border-color 160ms var(--ease-out), transform 160ms var(--ease-out)',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 'var(--r-sm)',
                background: 'color-mix(in srgb, var(--gold) 14%, transparent)',
                color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Trophy size={21} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>انضم لبطولة</h3>
              <p style={{ fontSize: 13.5, color: 'var(--ink-3)', lineHeight: 1.65, margin: 0 }}>
                سجّل بكود البطولة ونافس في التصفيات وشجرة النهائيات الحية.
              </p>
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--gold)' }}>
              إدخال كود البطولة <ArrowLeft size={15} />
            </span>
          </Link>

          <Link to="/player/join" className="card" style={{
            padding: 22, textDecoration: 'none', color: 'var(--ink)',
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18,
            transition: 'border-color 160ms var(--ease-out), transform 160ms var(--ease-out)',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 'var(--r-sm)',
                background: 'color-mix(in srgb, var(--navy) 12%, transparent)',
                color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Users size={21} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>غرفة مسابقة مباشرة</h3>
              <p style={{ fontSize: 13.5, color: 'var(--ink-3)', lineHeight: 1.65, margin: 0 }}>
                افتح شاشة إدخال الكود الكاملة واختر اسمك في المسابقة.
              </p>
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--navy)' }}>
              دخول بكود الغرفة <ArrowLeft size={15} />
            </span>
          </Link>
        </section>

        {/* Bottom Utility Row */}
        <section style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}>
          <Link to="/player/profile" className="btn btn-soft btn-sm">
            <User size={14} /> سجل المباريات والإحصائيات
          </Link>
          <button
            onClick={() => useAuthStore.getState().signOut()}
            className="btn btn-soft btn-sm"
            style={{ color: 'var(--alert)' }}
          >
            <LogOut size={14} /> تسجيل الخروج
          </button>
        </section>

      </main>
    </div>
  )
}
