import { duelService } from '../../services/gameService'
import { tournamentService } from '../../services/tournamentService'

import { profileRepository } from '../../repositories/profileRepository'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { RotateCcw, Trophy, Zap, X, Bell, CheckCheck, Users, Swords, User } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useAuthStore } from '../../stores/authStore'
import { getActiveTournamentIds, removeActiveTournamentId } from '../../utils/activeTournament'

function formatDate() {
  const now = new Date()
  const days   = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY']
  const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']
  return `${days[now.getDay()]} · ${now.getDate()} ${months[now.getMonth()]}`
}

/* ── Notification Panel ─────────────────────────────────────────────────────── */
function NotificationPanel({ notifications, uid, onClose, onMarkAllRead }) {
  return createPortal(
    <>
      <div className="fixed inset-0 z-[49998]" onClick={onClose} />
      <div style={{
        position: 'fixed', top: 64, right: 16, width: 'min(320px, calc(100vw - 24px))',
        background: 'var(--paper)', border: '1px solid var(--rule-strong)',
        borderTop: '3px double var(--rule-strong)', borderRadius: 'var(--r-sm)',
        boxShadow: 'var(--shadow-3)', zIndex: 49999, overflow: 'hidden',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 16px', borderBottom: '1px solid var(--rule)', background: 'var(--paper-2)',
        }}>
          <button
            onClick={onClose}
            aria-label="إغلاق الإشعارات"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', padding: 6, display: 'flex' }}
          >
            <X size={15} />
          </button>
          <span className="ar" style={{ fontWeight: 600, fontSize: 14, color: 'var(--ink)' }}>الإشعارات</span>
        </div>

        <div style={{ maxHeight: 340, overflowY: 'auto' }}>
          {notifications.length === 0 ? (
            <p className="ar" style={{ color: 'var(--ink-4)', fontSize: 13, textAlign: 'center', padding: '32px 16px' }}>لا توجد إشعارات</p>
          ) : notifications.map(n => (
            <div key={n.id} style={{
              padding: '12px 16px', borderBottom: '1px solid var(--rule)',
              background: !n.read ? 'color-mix(in srgb, var(--burgundy) 5%, var(--paper))' : 'transparent',
            }}>
              {n.type === 'game_finished' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, textAlign: 'right' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                    {!n.read && <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--burgundy)', flexShrink: 0 }} />}
                    <span className="ar" style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink)' }}>{n.room_title}</span>
                    <Trophy size={12} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                  </div>
                  <p className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                    مرتبتك: <strong style={{ color: 'var(--ink)' }}>#{n.my_rank}</strong>
                    {' '}· نقاطك: <strong style={{ color: 'var(--burgundy)' }}>{n.my_score}</strong>
                    {' '}من {n.total_players} لاعب
                  </p>
                  {n.full_leaderboard?.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
                      {n.full_leaderboard.slice(0, 5).map(p => (
                        <div key={p.user_id} style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          fontSize: 11, padding: '2px 6px', borderRadius: 'var(--r-xs)',
                          background: p.user_id === uid ? 'color-mix(in srgb, var(--burgundy) 10%, transparent)' : 'transparent',
                          color: p.user_id === uid ? 'var(--burgundy)' : 'var(--ink-3)',
                        }}>
                          <span style={{ fontFamily: 'var(--mono)' }}>#{p.rank}</span>
                          <span style={{ flex: 1, textAlign: 'right', margin: '0 8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--arabic)' }}>{p.nickname}</span>
                          <span style={{ fontFamily: 'var(--mono)', fontWeight: 700 }}>{p.score}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {n.created_at && (
                    <p className="folio" style={{ marginTop: 4 }}>
                      {new Date(n.created_at).toLocaleString('ar-EG')}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {notifications.length > 0 && (
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--rule)', background: 'var(--paper-2)' }}>
            <button onClick={onMarkAllRead} className="ar" style={{
              display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6,
              width: '100%', background: 'none', border: 'none', cursor: 'pointer',
              fontSize: 12, color: 'var(--ink-2)', fontFamily: 'var(--arabic)',
            }}>
              <CheckCheck size={13} /> تحديد الكل كمقروء
            </button>
          </div>
        )}
      </div>
    </>,
    document.body
  )
}

/* ── Constants ────────────────────────────────────────────────────────────── */
const TOURNAMENT_STATUS_AR = {
  registration: 'قيد التسجيل — انتظر البدء',
  ffa:          'FFA جارية — ادخل الآن',
  transition:   'جاري الانتقال للـ Bracket…',
  bracket:      'مرحلة الـ Bracket',
  finished:     'انتهت البطولة',
}

/* ── Page ─────────────────────────────────────────────────────────────────── */
export default function PlayerDashboard() {
  const { profile, session } = useAuth()
  const navigate = useNavigate()
  const uid = session?.uid

  const [activeDuel,           setActiveDuel]           = useState(null)
  const [activeTournament,     setActiveTournament]     = useState(null)
  const [tournamentEliminated, setTournamentEliminated] = useState(false)
  const [notifications,        setNotifications]        = useState([])
  const [showNotifications,    setShowNotifications]    = useState(false)

  const markAllRead=async()=>{await Promise.all(notifications.filter(n=>!n.read).map(n=>profileRepository.markRead(n.id)))}

  useEffect(()=>{const id=localStorage.getItem('activeDuelId');if(!id||!uid)return;let active=true;duelService.get(id).then(data=>{if(!active)return;if(data.status!=='finished'&&data.players?.[uid])setActiveDuel({id,...data});else localStorage.removeItem('activeDuelId')}).catch(()=>{});return()=>{active=false}},[uid])

  useEffect(()=>{if(!uid)return;const states=new Map();const update=()=>{const values=[...states.values()].sort((a,b)=>(b.created_at||0)-(a.created_at||0));setActiveTournament(values.find(t=>['registration','ffa','transition','bracket'].includes(t.status))||values[0]||null)};const close=getActiveTournamentIds().map(id=>tournamentService.watch(id,data=>{states.set(id,{id,...data.tournament});update()}));return()=>close.forEach(fn=>fn())},[uid])

  useEffect(()=>{if(!activeTournament||!uid)return;let active=true;tournamentService.get(activeTournament.id).then(data=>{if(active)setTournamentEliminated(data.ffa_results?.find(r=>r.uid===uid)?.advanced===false)}).catch(()=>{});return()=>{active=false}},[activeTournament?.id,activeTournament?.status,uid])

  useEffect(()=>{if(!session)return;return profileRepository.watchNotifications(session.authUserId,setNotifications)},[session])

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
  const firstName        = profile?.display_name?.split(' ')[0] || 'Scholar'
  const showTournament   = Boolean(activeTournament && tournamentDest)
  const showDuelRejoin   = Boolean(activeDuel && rejoinPath)
  const hasActiveBanners = showTournament || showDuelRejoin

  return (
    <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column' }}>

      {/* ── Masthead ───────────────────────────────────────────────────── */}
      <header className="mr-masthead">
        <span className="folio" style={{ flex: 1 }}>Scholar</span>

        <Link to="/" aria-label="Med Royale Home" style={{ display: 'flex', alignItems: 'center' }}>
          <svg width={32} height={32} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="50" cy="50" r="46" stroke="var(--ink)" strokeWidth="1.5" />
            <circle cx="50" cy="50" r="40" stroke="var(--ink)" strokeWidth="0.75" opacity="0.4" />
            <circle cx="50" cy="6"  r="1.6" fill="var(--ink)" opacity="0.4" />
            <circle cx="50" cy="94" r="1.6" fill="var(--ink)" opacity="0.4" />
            <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
              fontFamily="Fraunces, Georgia, serif" fontSize="28" fontWeight="500" fill="var(--ink)">MR</text>
          </svg>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, justifyContent: 'flex-end' }}>
          <button
            onClick={() => { setShowNotifications(v => !v); if (!showNotifications) markAllRead() }}
            aria-label="الإشعارات"
            style={{
              position: 'relative', background: 'var(--paper-2)', border: '1px solid var(--rule)',
              borderRadius: 'var(--r-sm)', width: 38, height: 38, cursor: 'pointer', color: 'var(--ink-2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'border-color 150ms var(--ease-out)',
            }}
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: -5, right: -5,
                minWidth: 18, height: 18, padding: '0 4px', borderRadius: '999px',
                background: 'var(--burgundy)', color: '#F4F1EA',
                fontSize: 9.5, fontFamily: 'var(--mono)', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{unreadCount}</span>
            )}
          </button>

          <Link to="/player/profile" aria-label="الملف الشخصي" style={{ display: 'block', flexShrink: 0 }}>
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" style={{ width: 38, height: 38, borderRadius: '50%', border: '1.5px solid var(--ink)', objectFit: 'cover', display: 'block' }} />
            ) : (
              <div style={{ width: 38, height: 38, borderRadius: '50%', border: '1.5px solid var(--ink)', background: 'var(--paper-3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontFamily: 'var(--serif)', fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}>
                  {(profile?.display_name || '?').slice(0, 2).toUpperCase()}
                </span>
              </div>
            )}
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

      {/* ── Main Content Container ─────────────────────────────────────── */}
      <main className="mr-container" style={{ flex: 1, paddingTop: 'clamp(28px, 4vw, 48px)', paddingBottom: 64, display: 'flex', flexDirection: 'column', gap: 28 }}>

        {/* Welcome Header */}
        <section className="mr-fade-up" style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16,
          paddingBottom: 22, borderBottom: '1px solid var(--rule)',
        }}>
          <div>
            <p className="folio" style={{ marginBottom: 10 }}>{formatDate()}</p>
            <h1 style={{
              fontFamily: 'var(--serif)', fontWeight: 400,
              fontSize: 'clamp(32px, 5.5vw, 56px)', lineHeight: 1.08,
              letterSpacing: '-0.02em', margin: 0, color: 'var(--ink)',
            }}>
              Welcome back,{' '}
              <em style={{
                fontWeight: 400,
                fontStyle: 'normal',
                color: 'var(--burgundy)',
                fontFamily: 'var(--arabic), var(--serif)',
              }}>
                {firstName}.
              </em>
            </h1>
          </div>
          <Link to="/player/profile" className="btn btn-soft btn-sm" style={{ gap: 6 }}>
            <User size={14} />
            <span className="ar" style={{ fontFamily: 'var(--arabic)' }}>ملفي الشخصي</span>
          </Link>
        </section>

        {/* Active Live Banners */}
        {hasActiveBanners && (
          <section className="mr-fade-up mr-fade-up-1" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {showTournament && (
              <div style={{
                border: `1px solid ${activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)'}`,
                borderLeft: `4px solid ${activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)'}`,
                borderRadius: 'var(--r-sm)',
                padding: '16px 18px',
                background: activeTournament.status === 'ffa' && !tournamentEliminated
                  ? 'color-mix(in srgb, var(--gold) 8%, var(--paper))'
                  : 'color-mix(in srgb, var(--burgundy) 7%, var(--paper))',
                display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 220px', minWidth: 0 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 'var(--r-xs)', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: activeTournament.status === 'ffa' && !tournamentEliminated
                      ? 'color-mix(in srgb, var(--gold) 18%, transparent)'
                      : 'color-mix(in srgb, var(--burgundy) 14%, transparent)',
                    color: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)',
                  }}>
                    {activeTournament.status === 'ffa' && !tournamentEliminated ? <Zap size={17} /> : <Trophy size={17} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p className="ar" style={{ fontWeight: 600, fontSize: 14.5, color: 'var(--ink)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {activeTournament.title}
                    </p>
                    <p className="ar" style={{ fontSize: 12, margin: '2px 0 0', color: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)' }}>
                      {tournamentEliminated && activeTournament.status !== 'finished'
                        ? 'خرجت من البطولة'
                        : (TOURNAMENT_STATUS_AR[activeTournament.status] || activeTournament.status)}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    onClick={() => navigate(tournamentDest)}
                    className="btn btn-sm ar"
                    style={{
                      fontFamily: 'var(--arabic)', fontWeight: 600,
                      background: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)',
                      borderColor: activeTournament.status === 'ffa' && !tournamentEliminated ? 'var(--gold)' : 'var(--burgundy)',
                      color: '#F4F1EA',
                    }}
                  >
                    {activeTournament.status === 'finished'
                      ? 'شاهد النتيجة النهائية'
                      : tournamentEliminated
                        ? 'شاهد شجرة البطولة'
                        : activeTournament.status === 'ffa'
                          ? 'ادخل FFA الآن'
                          : 'متابعة البطولة'}
                  </button>
                  {activeTournament.status === 'finished' && (
                    <button
                      onClick={() => { removeActiveTournamentId(activeTournament?.id); setActiveTournament(null) }}
                      aria-label="إغلاق التنبيه"
                      style={{ background: 'none', border: '1px solid var(--rule)', borderRadius: 'var(--r-sm)', cursor: 'pointer', color: 'var(--ink-3)', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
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
                  background: 'color-mix(in srgb, var(--gold) 8%, var(--paper))',
                  border: '1px solid var(--gold)', borderLeft: '4px solid var(--gold)',
                  borderRadius: 'var(--r-sm)', padding: '14px 18px', cursor: 'pointer',
                  textAlign: 'start', transition: 'background 150ms var(--ease-out)',
                }}
              >
                <RotateCcw size={16} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="ar" style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--ink)', margin: 0 }}>لديك دويل جارٍ الآن</p>
                  <p className="ar" style={{ fontSize: 12, color: 'var(--ink-3)', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {activeDuel.deck_title}
                  </p>
                </div>
                <span className="tag tag-gold ar" style={{ fontSize: 11, fontFamily: 'var(--arabic)' }}>ارجع للدويل</span>
              </button>
            )}
          </section>
        )}

        {/* ── Actions — 3-Column Editorial Broadsheet Grid ──────────────── */}
        <section className="mr-fade-up mr-fade-up-2">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span className="folio" style={{ letterSpacing: '0.18em' }}>CHOOSE YOUR ARENA</span>
            <span className="folio" style={{ color: 'var(--ink-4)' }}>3 MODES</span>
          </div>

          <div className="mr-mode-grid">
            {/* I · Join a Room */}
            <Link to="/player/join" className="mr-mode-card mr-mode-card-primary">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
                  <span style={{
                    fontFamily: 'var(--serif)', fontStyle: 'italic', fontWeight: 400,
                    fontSize: 44, lineHeight: 1, color: 'var(--paper)', opacity: 0.72,
                  }}>I.</span>
                  <Users size={20} style={{ color: 'var(--paper)', opacity: 0.72 }} />
                </div>
                <h2 style={{ fontFamily: 'var(--serif)', fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em', margin: '0 0 8px', color: 'var(--paper)', lineHeight: 1.1 }}>
                  Join a Room
                </h2>
                <p className="ar" style={{ fontSize: 14, color: 'var(--paper)', opacity: 0.85, margin: 0, lineHeight: 1.65 }}>
                  أدخل كود الغرفة المكون من 6 حروف ونافس زملاءك مباشرة.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, borderTop: '1px solid color-mix(in srgb, var(--paper) 20%, transparent)' }}>
                <span className="folio" style={{ color: 'var(--paper)', opacity: 0.9 }}>ENTER ROOM</span>
                <span className="folio mr-mode-arrow" style={{ color: 'var(--paper)', fontSize: 13 }}>→</span>
              </div>
            </Link>

            {/* II · Open a Duel */}
            <Link to="/player/decks" className="mr-mode-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
                  <span style={{
                    fontFamily: 'var(--serif)', fontStyle: 'italic', fontWeight: 400,
                    fontSize: 44, lineHeight: 1, color: 'var(--burgundy)',
                  }}>II.</span>
                  <Swords size={20} style={{ color: 'var(--burgundy)', opacity: 0.85 }} />
                </div>
                <h2 style={{ fontFamily: 'var(--serif)', fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em', margin: '0 0 8px', color: 'var(--ink)', lineHeight: 1.1 }}>
                  Open a Duel
                </h2>
                <p className="ar" style={{ fontSize: 14, color: 'var(--ink-2)', margin: 0, lineHeight: 1.65 }}>
                  اختر بنك الأسئلة وافتح تحدي 1v1 سريع مع أي زميل.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, borderTop: '1px solid var(--rule)' }}>
                <span className="folio" style={{ color: 'var(--burgundy)' }}>BROWSE DECKS</span>
                <span className="folio mr-mode-arrow" style={{ color: 'var(--burgundy)', fontSize: 13 }}>→</span>
              </div>
            </Link>

            {/* III · Join a Tournament */}
            <Link to="/tournament/join" className="mr-mode-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
                  <span style={{
                    fontFamily: 'var(--serif)', fontStyle: 'italic', fontWeight: 400,
                    fontSize: 44, lineHeight: 1, color: 'var(--gold)',
                  }}>III.</span>
                  <Trophy size={20} style={{ color: 'var(--gold)', opacity: 0.85 }} />
                </div>
                <h2 style={{ fontFamily: 'var(--serif)', fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em', margin: '0 0 8px', color: 'var(--ink)', lineHeight: 1.1 }}>
                  Join a Tournament
                </h2>
                <p className="ar" style={{ fontSize: 14, color: 'var(--ink-2)', margin: 0, lineHeight: 1.65 }}>
                  انضم بكود البطولة ونافس في التصفيات وشجرة النهائيات.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, borderTop: '1px solid var(--rule)' }}>
                <span className="folio" style={{ color: 'var(--gold)' }}>ENTER CODE</span>
                <span className="folio mr-mode-arrow" style={{ color: 'var(--gold)', fontSize: 13 }}>→</span>
              </div>
            </Link>
          </div>
        </section>

      </main>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer className="mr-footer-safe" style={{
        borderTop: '1px solid var(--rule)',
        padding: '14px clamp(16px, 3vw, 36px)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <button
          onClick={() => useAuthStore.getState().signOut()}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: 'var(--ink-3)', padding: '4px 0',
          }}
        >
          Sign Out
        </button>
        <span className="folio">Player · Dashboard</span>
      </footer>

    </div>
  )
}
