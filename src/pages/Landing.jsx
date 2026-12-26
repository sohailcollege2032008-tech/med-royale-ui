import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Users, Swords, Trophy } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import GoogleSignInButton from '../components/auth/GoogleSignInButton'
import { takeReturnTo } from '../utils/returnTo'

function MRMonogram({ size = 36, color = 'var(--ink)' }) {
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
    </svg>
  )
}

const FEATURES = [
  {
    title: 'غرف مسابقات مباشرة',
    desc: 'ادخل بكود الغرفة ونافس دفعتك كلها في نفس اللحظة مع ترتيب مباشر.',
    icon: Users,
    accent: 'var(--ink)',
  },
  {
    title: 'تحديات 1v1',
    desc: 'اختر بنك الأسئلة وتحدى زميلك وجهاً لوجه مع حساب سرعة الإجابة.',
    icon: Swords,
    accent: 'var(--burgundy)',
  },
  {
    title: 'بطولات خروج المغلوب',
    desc: 'تصفيات جماعية تليها شجرة نهائيات حية حتى تتويج بطل الدفعة.',
    icon: Trophy,
    accent: 'var(--gold)',
  },
]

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

  const roleLabel    = profile?.role === 'owner' ? 'مالك المنصة' : profile?.role === 'host' ? 'منظّم مسابقات' : 'طالب طب'
  const roleTagClass = profile?.role === 'owner' ? 'tag tag-gold' : profile?.role === 'host' ? 'tag tag-navy' : 'tag tag-ghost'
  const dashPath     = profile?.role === 'owner' ? '/owner/dashboard' : profile?.role === 'host' ? '/host/dashboard' : '/player/dashboard'
  const dashLabel    = profile?.role === 'owner' ? 'لوحة المالك' : profile?.role === 'host' ? 'لوحة المنظّم' : 'ادخل الساحة الآن'

  return (
    <div className="paper-grain ar" dir="rtl" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column', fontFamily: 'var(--arabic)' }}>

      {/* Top Masthead */}
      <header className="mr-masthead" dir="ltr">
        <span className="folio mr-masthead-side" style={{ flex: 1 }}>AL-AZHAR · BATCH 62</span>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <MRMonogram size={34} />
          <span style={{ fontFamily: 'var(--serif)', fontSize: 18, fontWeight: 500, letterSpacing: '0.1em', color: 'var(--ink)', whiteSpace: 'nowrap' }}>
            MED ROYALE
          </span>
        </div>
        <span className="folio mr-masthead-side" style={{ flex: 1, textAlign: 'right' }}>QUIZ ARENA</span>
      </header>

      {/* Main Hero */}
      <main className="mr-container" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 'clamp(36px, 6vw, 68px)',
        paddingBottom: 'clamp(40px, 6vw, 68px)',
        gap: 'clamp(32px, 5vw, 52px)',
      }}>

        <section className="mr-fade-up" style={{ maxWidth: 680, width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            fontSize: 12.5, fontWeight: 700, color: 'var(--burgundy)',
            padding: '4px 12px', border: '1px solid color-mix(in srgb, var(--burgundy) 35%, transparent)',
            borderRadius: 'var(--r-xs)', background: 'color-mix(in srgb, var(--burgundy) 7%, transparent)',
          }}>
            مشروع دكتور · ساحة المسابقات الطبية
          </span>

          <h1 style={{
            fontFamily: 'var(--arabic)',
            fontSize: 'clamp(32px, 6vw, 54px)',
            fontWeight: 800,
            lineHeight: 1.2,
            margin: 0,
            color: 'var(--ink)',
            textAlign: 'center',
          }}>
            نافس دفعتك، ثبّت معلوماتك،<br />
            <span style={{ color: 'var(--burgundy)' }}>واحسمها بالأسرع.</span>
          </h1>

          <p style={{
            fontSize: 'clamp(15px, 2vw, 17.5px)',
            color: 'var(--ink-2)',
            lineHeight: 1.75,
            maxWidth: 520,
            margin: 0,
            textAlign: 'center',
          }}>
            مسابقات MCQ تفاعلية لطلبة الطب — غرف لايف، تحديات ثنائية 1v1، وبطولات خروج المغلوب بأسئلة عربية وإنجليزية وصور إكلينيكية.
          </p>

          {/* Primary Auth Area */}
          <div style={{ width: '100%', maxWidth: 340, marginTop: 8 }}>
            {!initialized && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '14px 0', color: 'var(--ink-3)' }}>
                <span style={{
                  display: 'inline-block', width: 16, height: 16,
                  border: '2px solid var(--rule)', borderTopColor: 'var(--ink)',
                  borderRadius: '50%', animation: 'mr-spin 1.1s linear infinite',
                }} />
                <span style={{ fontSize: 13.5, fontWeight: 600 }}>جاري التحميل...</span>
              </div>
            )}

            {initialized && !session && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <GoogleSignInButton />
                <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: 0, textAlign: 'center' }}>
                  تسجيل دخول فوري بحساب جوجل · مجاني تماماً للطلبة
                </p>
              </div>
            )}

            {initialized && session && !profile && (
              <div className="card" style={{ padding: '22px 20px', display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'center' }}>
                <span className="tag tag-alert" style={{ alignSelf: 'center', fontFamily: 'var(--arabic)' }}>
                  {isRetrying ? 'جاري المحاولة...' : 'تعذّر تحميل بيانات الحساب'}
                </span>
                <button onClick={handleRetry} disabled={isRetrying} className="btn btn-solid" style={{ width: '100%', fontFamily: 'var(--arabic)' }}>
                  إعادة المحاولة
                </button>
                <button onClick={handleSignOut} disabled={isRetrying} className="btn btn-soft btn-sm" style={{ width: '100%', color: 'var(--alert)', borderColor: 'var(--alert)', fontFamily: 'var(--arabic)' }}>
                  تسجيل الخروج
                </button>
              </div>
            )}

            {initialized && session && profile && (
              <div className="card-flat" style={{ padding: '22px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, borderTop: '2px solid var(--ink)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: '50%',
                    border: '2px solid var(--ink)', overflow: 'hidden',
                    background: 'var(--paper-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    {profile.avatar_url
                      ? <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <span style={{ fontFamily: 'var(--serif)', fontSize: 18, fontWeight: 500, color: 'var(--ink)' }}>
                          {(profile.display_name || '?').slice(0, 2).toUpperCase()}
                        </span>
                    }
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--ink)', margin: 0 }}>{profile.display_name}</p>
                    <span className={roleTagClass} style={{ marginTop: 4, fontSize: 10.5, fontFamily: 'var(--arabic)' }}>{roleLabel}</span>
                  </div>
                </div>
                <Link to={dashPath} className="btn btn-burgundy btn-lg" style={{ width: '100%', fontFamily: 'var(--arabic)', fontWeight: 700 }}>
                  {dashLabel}
                </Link>
                {profile.role === 'owner' && (
                  <Link to="/host/dashboard" className="btn btn-soft btn-sm" style={{ width: '100%', fontFamily: 'var(--arabic)' }}>
                    لوحة المنظّم
                  </Link>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Clean 3-Card Feature Strip */}
        <section className="mr-fade-up mr-fade-up-1" style={{ width: '100%', maxWidth: 960 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: 14 }}>
            {FEATURES.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} style={{
                  padding: '22px 20px',
                  background: 'var(--paper-2)',
                  border: '1px solid var(--rule)',
                  borderTop: `2px solid ${item.accent}`,
                  borderRadius: 'var(--r-sm)',
                  display: 'flex', flexDirection: 'column', gap: 10,
                }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 'var(--r-xs)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: `color-mix(in srgb, ${item.accent} 10%, var(--paper))`,
                    color: item.accent,
                    border: `1px solid color-mix(in srgb, ${item.accent} 30%, transparent)`,
                  }}>
                    <Icon size={19} />
                  </div>
                  <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--ink)' }}>{item.title}</h2>
                  <p style={{ fontSize: 13.5, color: 'var(--ink-3)', lineHeight: 1.7, margin: 0 }}>{item.desc}</p>
                </div>
              )
            })}
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="rule mr-footer-safe" style={{
        padding: '14px clamp(16px, 3vw, 36px)',
        display: 'flex', flexWrap: 'wrap',
        justifyContent: 'space-between', alignItems: 'center', gap: 8,
      }}>
        <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>جامعة الأزهر · كلية الطب · دفعة 62</span>
        <span className="folio" style={{ color: 'var(--ink-4)' }}>MED ROYALE</span>
      </footer>

    </div>
  )
}
