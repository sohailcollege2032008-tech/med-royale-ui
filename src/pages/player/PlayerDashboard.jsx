import { duelService, roomService } from '../../services/gameService'
import { tournamentService } from '../../services/tournamentService'
import { profileRepository } from '../../repositories/profileRepository'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { RotateCcw, Trophy, Zap, X, Bell, CheckCheck, Users, Swords, User, ArrowLeft, LogOut } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useAuthStore } from '../../stores/authStore'
import { getActiveTournamentIds, removeActiveTournamentId, addActiveTournamentId } from '../../utils/activeTournament'

/* ── Notification Panel ─────────────────────────────────────────────────────── */
function NotificationPanel({ notifications, uid, onClose, onMarkAllRead }) {
  return createPortal(
    <>
      <div className="fixed inset-0 z-[49998]" onClick={onClose} />
      <div dir="rtl" style={{
        position: 'fixed', top: 64, left: 16, width: 'min(320px, calc(100vw - 24px))',
        background: 'var(--paper)', border: '1px solid var(--rule-strong)',
        borderTop: '3px double var(--rule-strong)', borderRadius: 'var(--r-sm)',
        boxShadow: 'var(--shadow-3)', zIndex: 49999, overflow: 'hidden', fontFamily: 'var(--arabic)',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 16px', borderBottom: '1px solid var(--rule)', background: 'var(--paper-2)',
        }}>
          <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)' }}>الإشعارات</span>
          <button
            onClick={onClose}
            aria-label="إغلاق الإشعارات"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', padding: 4, display: 'flex' }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ maxHeight: 340, overflowY: 'auto' }}>
          {notifications.length === 0 ? (
            <p style={{ color: 'var(--ink-4)', fontSize: 13.5, textAlign: 'center', padding: '32px 16px' }}>لا توجد إشعارات حالياً</p>
          ) : notifications.map(n => (
            <div key={n.id} style={{
              padding: '12px 16px', borderBottom: '1px solid var(--rule)',
              background: !n.read ? 'color-mix(in srgb, var(--burgundy) 6%, var(--paper))' : 'transparent',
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
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--rule)', background: 'var(--paper-2)' }}>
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

  // Quick-join room code straight from dashboard (1-step UX)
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
    <div className="paper-grain ar" dir="rtl" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column', fontFamily: 'var(--arabic)' }}>

      {/* Persistent Arabic-first Header */}
      <header className="mr-masthead" style={{ gap: 12 }}>
        <Link to="/player/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'var(--ink)' }}>
          <svg width={32} height={32} viewBox="0 0 100 100" fill="none" aria-hidden="true">
            <circle cx="50" cy="50" r="46" stroke="var(--ink)" strokeWidth="1.5" />
            <circle cx="50" cy="50" r="40" stroke="var(--ink)" strokeWidth="0.75" opacity="0.4" />
            <text x="50" y="54" textAnchor="middle" dominantBaseline="central"
              fontFamily="Fraunces, Georgia, serif" fontSize="28" fontWeight="500" fill="var(--ink)">MR</text>
          </svg>
          <span style={{ fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 500, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
            MED ROYALE
          </span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={() => { setShowNotifications(v => !v); if (!showNotifications) markAllRead() }}
            aria-label="الإشعارات"
            style={{
              position: 'relative', background: 'var(--paper-2)', border: '1px solid var(--rule)',
              borderRadius: 'var(--r-sm)', width: 38, height: 38, cursor: 'pointer', color: 'var(--ink-2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: -5, left: -5,
                minWidth: 18, height: 18, padding: '0 4px', borderRadius: '999px',
                background: 'var(--burgundy)', color: '#F4F1EA',
                fontSize: 9.5, fontFamily: 'var(--mono)', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{unreadCount}</span>
            )}
          </button>

          <Link to="/player/profile" aria-label="حسابي" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none',
            padding: '3px 10px 3px 3px', borderRadius: '999px',
            border: '1px solid var(--rule)', background: 'var(--paper-2)', color: 'var(--ink)',
          }}>
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--ink)', color: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>
                {firstName.slice(0, 1)}
              </div>
            )}
            <span className="mr-masthead-side" style={{ fontSize: 13, fontWeight: 600 }}>{firstName}</span>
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

      <main className="mr-container" style={{ flex: 1, maxWidth: 920, paddingTop: 'clamp(24px, 4vw, 40px)', paddingBottom: 64, display: 'flex', flexDirection: 'column', gap: 22 }}>

        {/* Welcome Greeting */}
        <section className="mr-fade-up">
          <h1 style={{ fontSize: 'clamp(26px, 4.5vw, 38px)', fontWeight: 800, margin: 0, color: 'var(--ink)', lineHeight: 1.25 }}>
            أهلاً يا <span style={{ color: 'var(--burgundy)' }}>{firstName}</span>
          </h1>
          <p style={{ fontSize: 14.5, color: 'var(--ink-3)', margin: '4px 0 0' }}>
            جاهز للجولة الجاية؟ ادخل كود الغرفة مباشرة أو اختار تحدي.
          </p>
        </section>

        {/* Active Live Banners */}
        {hasActiveBanners && (
          <section className="mr-fade-up mr-fade-up-1" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {showTournament && (
              <div style={{
                border: `1px solid ${activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)'}`,
                borderRight: `4px solid ${activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)'}`,
                borderRadius: 'var(--r-sm)', padding: '14px 16px',
                background: activeTournament.status === 'ffa' && !tournamentEliminated
                  ? 'color-mix(in srgb, var(--gold) 9%, var(--paper))'
                  : 'color-mix(in srgb, var(--burgundy) 8%, var(--paper))',
                display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 200px' }}>
                  {activeTournament.status === 'ffa' && !tournamentEliminated ? <Zap size={18} style={{ color: 'var(--gold)' }} /> : <Trophy size={18} style={{ color: 'var(--burgundy)' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--ink)', margin: 0 }}>{activeTournament.title}</p>
                    <p style={{ fontSize: 12.5, margin: '2px 0 0', color: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)', fontWeight: 600 }}>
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
                      fontFamily: 'var(--arabic)', fontWeight: 700,
                      background: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)',
                      borderColor: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)',
                      color: '#F4F1EA',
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
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                  background: 'color-mix(in srgb, var(--gold) 9%, var(--paper))',
                  border: '1px solid var(--gold)', borderRight: '4px solid var(--gold)',
                  borderRadius: 'var(--r-sm)', padding: '14px 16px', cursor: 'pointer', textAlign: 'right',
                }}
              >
                <RotateCcw size={17} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)', margin: 0 }}>عندك تحدي شغال دلوقتي</p>
                  <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '2px 0 0' }}>{activeDuel.deck_title}</p>
                </div>
                <span className="tag tag-gold" style={{ fontFamily: 'var(--arabic)', fontWeight: 700 }}>ارجع للتحدي</span>
              </button>
            )}
          </section>
        )}

        {/* Quick-Join Room Card (Primary Action, 1-step UX) */}
        <section className="mr-fade-up mr-fade-up-1" style={{
          background: 'var(--ink)', color: 'var(--paper)',
          borderRadius: 'var(--r-md)', padding: 'clamp(22px, 3.5vw, 30px)',
          boxShadow: 'var(--shadow-2)',
          display: 'flex', flexDirection: 'column', gap: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 'var(--r-sm)',
                background: 'color-mix(in srgb, var(--paper) 12%, transparent)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <Users size={20} style={{ color: 'var(--paper)' }} />
              </div>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: 'var(--paper)' }}>ادخل غرفة مسابقة</h2>
                <p style={{ fontSize: 13, color: 'var(--paper)', opacity: 0.8, margin: '2px 0 0' }}>
                  اكتب كود الغرفة (أو البطولة) المكوّن من 6 حروف
                </p>
              </div>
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
                flex: '1 1 200px', minHeight: 48,
                padding: '10px 16px',
                fontFamily: 'var(--mono)', fontSize: 18, fontWeight: 700, letterSpacing: '0.22em',
                textAlign: 'center', textTransform: 'uppercase',
                background: 'var(--paper)', color: 'var(--ink)',
                border: '2px solid transparent', borderRadius: 'var(--r-sm)', outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={joining}
              className="btn btn-burgundy btn-lg"
              style={{
                flex: '0 0 auto', minWidth: 160,
                fontFamily: 'var(--arabic)', fontWeight: 700, fontSize: 15,
              }}
            >
              {joining ? 'جاري الدخول…' : quickCode.length === 6 ? 'ادخل الآن' : 'شاشة الكود'}
              <ArrowLeft size={16} />
            </button>
          </form>

          {joinError && (
            <p role="alert" style={{ fontSize: 13, fontWeight: 600, color: '#F5B5A9', margin: 0 }}>{joinError}</p>
          )}
        </section>

        {/* Secondary Actions Grid */}
        <section className="mr-fade-up mr-fade-up-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 14 }}>

          <Link to="/player/decks" style={{
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18,
            padding: '22px', textDecoration: 'none',
            background: 'var(--paper-2)', border: '1px solid var(--rule)',
            borderTop: '3px solid var(--burgundy)', borderRadius: 'var(--r-sm)',
            color: 'var(--ink)', transition: 'transform 160ms var(--ease-out), box-shadow 160ms var(--ease-out)',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{
                width: 40, height: 40, borderRadius: 'var(--r-xs)',
                background: 'color-mix(in srgb, var(--burgundy) 12%, var(--paper))',
                color: 'var(--burgundy)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Swords size={20} />
              </div>
              <h3 style={{ fontSize: 19, fontWeight: 700, margin: 0 }}>تحدي 1v1 مع زميلك</h3>
              <p style={{ fontSize: 13.5, color: 'var(--ink-3)', lineHeight: 1.65, margin: 0 }}>
                تصفّح بنوك الأسئلة المتاحة وابدأ مباراة سريعة مع أي زميل.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: 'var(--burgundy)' }}>
              <span>تصفّح البنوك</span>
              <ArrowLeft size={16} />
            </div>
          </Link>

          <Link to="/tournament/join" style={{
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18,
            padding: '22px', textDecoration: 'none',
            background: 'var(--paper-2)', border: '1px solid var(--rule)',
            borderTop: '3px solid var(--gold)', borderRadius: 'var(--r-sm)',
            color: 'var(--ink)', transition: 'transform 160ms var(--ease-out), box-shadow 160ms var(--ease-out)',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{
                width: 40, height: 40, borderRadius: 'var(--r-xs)',
                background: 'color-mix(in srgb, var(--gold) 14%, var(--paper))',
                color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Trophy size={20} />
              </div>
              <h3 style={{ fontSize: 19, fontWeight: 700, margin: 0 }}>انضم لبطولة</h3>
              <p style={{ fontSize: 13.5, color: 'var(--ink-3)', lineHeight: 1.65, margin: 0 }}>
                سجّل بكود البطولة ونافس في التصفيات وشجرة النهائيات الحية.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: 'var(--gold)' }}>
              <span>إدخال كود البطولة</span>
              <ArrowLeft size={16} />
            </div>
          </Link>

        </section>

        {/* Quick Links Row */}
        <section style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}>
          <Link to="/player/profile" className="btn btn-soft btn-sm" style={{ fontFamily: 'var(--arabic)', fontWeight: 600 }}>
            <User size={14} /> حسابي وسجل المباريات
          </Link>
          <button
            onClick={() => useAuthStore.getState().signOut()}
            className="btn btn-soft btn-sm"
            style={{ fontFamily: 'var(--arabic)', fontWeight: 600, color: 'var(--alert)', borderColor: 'color-mix(in srgb, var(--alert) 35%, var(--rule))' }}
          >
            <LogOut size={14} /> تسجيل الخروج
          </button>
        </section>

      </main>
    </div>
  )
}
