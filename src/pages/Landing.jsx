import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Users, Swords, Trophy } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import GoogleSignInButton from '../components/auth/GoogleSignInButton'
import { takeReturnTo } from '../utils/returnTo'

/* ── Brand Components ─────────────────────────────────────────────────────── */

function MRMonogram({ size = 40, color = 'var(--ink)' }) {
  const stroke = Math.max(1.5, size * 0.025)
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="transparent" stroke={color} strokeWidth={stroke} />
      <circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth={stroke * 0.5} opacity="0.4" />
      <text
        x="50" y="54"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="var(--serif)"
        fontSize="36"
        fontWeight="500"
        fill={color}
      >
        M<tspan dx="-3" fontStyle="italic" fontWeight="400">R</tspan>
      </text>
      <circle cx="50" cy="14" r="1.6" fill={color} opacity="0.5" />
      <circle cx="50" cy="86" r="1.6" fill={color} opacity="0.5" />
    </svg>
  )
}

function Lockup({ size = 'md', color = 'var(--ink)' }) {
  const mgSize = { sm: 30, md: 36, lg: 44 }[size] || 36
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color }}>
      <MRMonogram size={mgSize} color={color} />
      <div style={{ borderLeft: `1px solid ${color}`, opacity: 0.25, height: mgSize * 0.7 }} />
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
        <span style={{
          fontFamily: 'var(--serif)',
          fontSize: mgSize * 0.44,
          fontWeight: 500,
          letterSpacing: '0.12em',
          whiteSpace: 'nowrap',
        }}>
          MED ROYALE
        </span>
        <span style={{
          fontFamily: 'var(--mono)',
          fontSize: 8.5,
          letterSpacing: '0.2em',
          opacity: 0.65,
          marginTop: 3,
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        }}>
          Quiz Arena
        </span>
      </div>
    </div>
  )
}

const ARENA_MODES = [
  {
    num: 'I.',
    title: 'Live Rooms',
    titleAr: 'غرف مسابقات مباشرة',
    desc: 'انضم بكود الغرفة ونافس الدفعة كلها في الوقت الحقيقي مع ترتيب لحظي.',
    icon: Users,
    accent: 'var(--ink)',
  },
  {
    num: 'II.',
    title: '1v1 Duels',
    titleAr: 'تحديات ثنائية',
    desc: 'اختر بنك الأسئلة وواجه زميلك وجهاً لوجه مع مؤشر سرعة الإجابة.',
    icon: Swords,
    accent: 'var(--burgundy)',
  },
  {
    num: 'III.',
    title: 'Tournaments',
    titleAr: 'بطولات خروج المغلوب',
    desc: 'تصفيات جماعية تتبعها شجرة نهائيات حية حتى تتويج بطل الدفعة.',
    icon: Trophy,
    accent: 'var(--gold)',
  },
]

/* ── Page ─────────────────────────────────────────────────────────────────── */

export default function Landing() {
  const session     = useAuthStore(state => state.session)
  const profile     = useAuthStore(state => state.profile)
  const initialized = useAuthStore(state => state.initialized)
  const [isRetrying, setIsRetrying] = useState(false)
  const navigate = useNavigate()

  React.useEffect(() => {
    if (initialized && session && profile) {
      if (window.location.pathname !== '/') return
      const target = takeReturnTo() || (
        profile.role === 'owner' ? '/owner/dashboard' :
        profile.role === 'host'  ? '/host/dashboard'  : '/player/dashboard')
      navigate(target, { replace: true })
    }
  }, [initialized, session, profile, navigate])

  const handleSignOut = () => useAuthStore.getState().signOut()
  const handleRetry   = async () => {
    if (!session) return
    setIsRetrying(true)
    await useAuthStore.getState().fetchProfile(session)
    setIsRetrying(false)
  }

  const roleLabel    = profile?.role === 'owner' ? 'Owner' : profile?.role === 'host' ? 'Host' : 'Scholar'
  const roleTagClass = profile?.role === 'owner' ? 'tag tag-gold' : profile?.role === 'host' ? 'tag tag-navy' : 'tag tag-ghost'
  const dashPath     = profile?.role === 'owner' ? '/owner/dashboard' : profile?.role === 'host' ? '/host/dashboard' : '/player/dashboard'
  const dashLabel    = profile?.role === 'owner' ? 'Owner Dashboard' : profile?.role === 'host' ? 'Host Dashboard' : 'Enter the Arena'

  return (
    <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column' }}>

      {/* ── Masthead ───────────────────────────────────────────────────── */}
      <header className="mr-masthead">
        <span className="folio mr-masthead-side" style={{ flex: 1 }}>Academic · Medical Trivia</span>
        <div style={{ display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
          <Lockup size="md" />
        </div>
        <span className="folio mr-masthead-side" style={{ flex: 1, textAlign: 'right' }}>Al-Azhar · Batch 62</span>
      </header>

      {/* ── Hero + Auth + Arena Index ──────────────────────────────────── */}
      <main className="mr-container" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        paddingTop: 'clamp(36px, 6vw, 72px)',
        paddingBottom: 'clamp(40px, 6vw, 72px)',
        gap: 'clamp(36px, 5vw, 56px)',
      }}>

        {/* Hero Split on Desktop, Centered Stack on Mobile */}
        <section style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          alignItems: 'center',
          gap: 'clamp(28px, 5vw, 64px)',
        }}>
          {/* Editorial Copy */}
          <div className="mr-fade-up" style={{ textAlign: 'start' }}>
            <p className="folio" style={{ color: 'var(--burgundy)', letterSpacing: '0.2em', marginBottom: 14 }}>
              MASHROU3 DACTOOR · THE GAME
            </p>
            <h1 style={{
              fontFamily: 'var(--serif)',
              fontSize: 'clamp(40px, 6.8vw, 78px)',
              fontWeight: 400,
              lineHeight: 0.98,
              letterSpacing: '-0.025em',
              color: 'var(--ink)',
              margin: '0 0 20px',
            }}>
              An Academic<br />
              <em style={{ color: 'var(--burgundy)', fontWeight: 400 }}>Quiz Arena.</em>
            </h1>
            <p className="ar" style={{
              fontSize: 'clamp(15px, 1.8vw, 17px)',
              color: 'var(--ink-2)',
              lineHeight: 1.75,
              maxWidth: 460,
              margin: '0 0 22px',
            }}>
              منصة مسابقات طبية تفاعلية لطلبة الطب — اختبر معلوماتك في جولات مباشرة، تحديات 1v1، وبطولات خروج المغلوب بأسئلة عربية وإنجليزية وصور إكلينيكية.
            </p>

            {/* Quick editorial specs row */}
            <div style={{
              display: 'flex', flexWrap: 'wrap', gap: '8px 18px',
              paddingTop: 14, borderTop: '1px solid var(--rule)',
            }}>
              <span className="folio" style={{ color: 'var(--ink-3)' }}>RTL + English MCQs</span>
              <span className="folio" style={{ color: 'var(--ink-3)' }}>·</span>
              <span className="folio" style={{ color: 'var(--ink-3)' }}>MathJax &amp; ECG Images</span>
              <span className="folio" style={{ color: 'var(--ink-3)' }}>·</span>
              <span className="folio" style={{ color: 'var(--ink-3)' }}>Real-time Standings</span>
            </div>
          </div>

          {/* Auth Card */}
          <div className="mr-fade-up mr-fade-up-1" style={{ display: 'flex', justifyContent: 'center' }}>
            {!initialized && (
              <div className="card" style={{
                width: '100%', maxWidth: 380, padding: '44px 32px',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
                color: 'var(--ink-3)',
              }}>
                <span style={{
                  display: 'inline-block', width: 16, height: 16,
                  border: '2px solid var(--rule)', borderTopColor: 'var(--ink)',
                  borderRadius: '50%', animation: 'mr-spin 1.1s linear infinite',
                }} />
                <span className="folio">Loading Arena…</span>
              </div>
            )}

            {initialized && !session && (
              <div style={{
                width: '100%', maxWidth: 380,
                background: 'var(--paper-2)',
                border: '1px solid var(--rule)',
                borderTop: '3px double var(--rule-strong)',
                borderRadius: 'var(--r-sm)',
                padding: 'clamp(28px, 4vw, 38px) clamp(22px, 4vw, 32px)',
                boxShadow: 'var(--shadow-2)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
                textAlign: 'center',
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <span className="folio" style={{ color: 'var(--ink-3)', letterSpacing: '0.2em' }}>ADMISSION</span>
                  <h2 style={{ fontFamily: 'var(--serif)', fontSize: 24, fontWeight: 400, margin: 0, color: 'var(--ink)' }}>
                    Sign in to compete
                  </h2>
                  <p className="ar" style={{ fontSize: 13.5, color: 'var(--ink-3)', margin: 0, textAlign: 'center' }}>
                    سجّل دخولك بحساب جوجل وادخل الساحة فوراً
                  </p>
                </div>

                <div className="rule" style={{ width: '100%' }} />

                <GoogleSignInButton />

                <p className="folio" style={{ color: 'var(--ink-4)', fontSize: 9.5, letterSpacing: '0.08em', lineHeight: 1.5 }}>
                  Free for students · Syncs across mobile &amp; desktop
                </p>
              </div>
            )}

            {initialized && session && !profile && (
              <div className="card" style={{
                width: '100%', maxWidth: 380,
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
                padding: '32px 28px', textAlign: 'center',
                borderTop: '3px double var(--alert)',
              }}>
                <span className="tag tag-alert">
                  {isRetrying ? 'جاري المحاولة...' : 'تعذّر تحميل بيانات الحساب'}
                </span>
                <p className="ar" style={{ color: 'var(--ink-3)', fontSize: 14, lineHeight: 1.6, margin: 0, textAlign: 'center' }}>
                  {isRetrying ? 'جاري إعادة تحميل بيانات حسابك...' : 'تحقق من الاتصال وحاول مجددًا.'}
                </p>
                <button onClick={handleRetry} disabled={isRetrying} className="btn btn-solid" style={{ width: '100%' }}>
                  إعادة المحاولة
                </button>
                <button onClick={handleSignOut} disabled={isRetrying} className="btn btn-sm" style={{ width: '100%', color: 'var(--alert)', borderColor: 'var(--alert)', background: 'transparent' }}>
                  تسجيل الخروج
                </button>
              </div>
            )}

            {initialized && session && profile && (
              <div className="card" style={{
                width: '100%', maxWidth: 380,
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18,
                padding: '34px 28px', background: 'var(--paper-2)',
                borderTop: '3px double var(--rule-strong)', boxShadow: 'var(--shadow-2)',
              }}>
                <div style={{
                  width: 68, height: 68, borderRadius: '50%',
                  border: '2px solid var(--ink)', overflow: 'hidden',
                  background: 'var(--paper-3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  {profile.avatar_url
                    ? <img src={profile.avatar_url} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ fontFamily: 'var(--serif)', fontSize: 24, fontWeight: 500, color: 'var(--ink)' }}>
                        {(profile.display_name || '?').slice(0, 2).toUpperCase()}
                      </span>
                  }
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <p style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, color: 'var(--ink)', margin: 0, lineHeight: 1.2 }}>
                    {profile.display_name}
                  </p>
                  <span className={roleTagClass}>{roleLabel}</span>
                </div>

                <div className="rule" style={{ width: '100%' }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%' }}>
                  <Link to={dashPath} className="btn btn-burgundy btn-lg" style={{ width: '100%', justifyContent: 'center' }}>
                    {dashLabel}
                  </Link>
                  {profile.role === 'owner' && (
                    <Link to="/host/dashboard" className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center' }}>
                      Host Dashboard
                    </Link>
                  )}
                  <button onClick={handleSignOut} className="btn btn-soft btn-sm ar" style={{ width: '100%', fontFamily: 'var(--arabic)' }}>
                    تسجيل الخروج
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3-Mode Editorial Index */}
        <section className="mr-fade-up mr-fade-up-2" aria-label="Game Modes">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span className="folio" style={{ letterSpacing: '0.18em' }}>COMPETITION FORMATS</span>
            <span className="folio" style={{ color: 'var(--ink-4)' }}>I — III</span>
          </div>
          <div className="mr-mode-grid">
            {ARENA_MODES.map((mode) => {
              const Icon = mode.icon
              return (
                <div key={mode.num} style={{
                  display: 'flex', flexDirection: 'column', gap: 10,
                  padding: '22px 22px',
                  borderBottom: '1px solid var(--rule)',
                  background: 'var(--paper)',
                }}
                  className="md:border-b-0 md:border-r md:last:border-r-0 border-[var(--rule)]"
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 28, lineHeight: 1, color: mode.accent }}>
                      {mode.num}
                    </span>
                    <Icon size={17} style={{ color: mode.accent, opacity: 0.85 }} />
                  </div>
                  <div>
                    <h3 style={{ fontFamily: 'var(--serif)', fontSize: 20, fontWeight: 500, margin: '0 0 2px', color: 'var(--ink)' }}>
                      {mode.title}
                    </h3>
                    <p className="ar" style={{ fontSize: 12.5, fontWeight: 600, color: mode.accent, margin: '0 0 6px' }}>
                      {mode.titleAr}
                    </p>
                    <p className="ar" style={{ fontSize: 13, color: 'var(--ink-3)', lineHeight: 1.65, margin: 0 }}>
                      {mode.desc}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

      </main>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer className="rule mr-footer-safe" style={{
        padding: '14px clamp(16px, 3vw, 36px)',
        display: 'flex', flexWrap: 'wrap',
        justifyContent: 'space-between', alignItems: 'center', gap: 8,
      }}>
        <span className="folio">Al-Azhar University · Faculty of Medicine · Batch 62</span>
        <span className="folio" style={{ color: 'var(--ink-4)' }}>Est. 2025</span>
      </footer>

    </div>
  )
}
