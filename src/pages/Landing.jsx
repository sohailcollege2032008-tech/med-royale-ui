import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Users, Swords, Trophy, Clock, CheckCircle2, ArrowLeft } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import GoogleSignInButton from '../components/auth/GoogleSignInButton'
import { takeReturnTo } from '../utils/returnTo'

function BrandMark() {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <div style={{
        width: 36, height: 36, borderRadius: 'var(--r-sm)',
        background: 'var(--burgundy)', color: '#FFFFFF',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--serif)', fontWeight: 800, fontSize: 15, letterSpacing: '-0.02em',
        boxShadow: '0 4px 12px color-mix(in srgb, var(--burgundy) 28%, transparent)',
        flexShrink: 0,
      }}>
        MR
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
        <span style={{ fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 800, color: 'var(--ink)', letterSpacing: '-0.01em' }}>
          Med Royale
        </span>
        <span style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--ink-3)' }}>
          ساحة المسابقات الطبية
        </span>
      </div>
    </div>
  )
}

const STEPS = [
  { num: '01', title: 'غرف مسابقات لايف', desc: 'ادخل بكود الغرفة ونافس دفعتك كلها لحظة بلحظة مع ترتيب مباشر.', icon: Users, color: 'var(--navy)' },
  { num: '02', title: 'تحديات ثنائية 1v1', desc: 'اختر بنك الأسئلة وافتح مواجهة مباشرة مع زميلك بحساب سرعة الإجابة.', icon: Swords, color: 'var(--burgundy)' },
  { num: '03', title: 'بطولات خروج المغلوب', desc: 'تصفيات جماعية تليها شجرة نهائيات حية حتى تتويج بطل الدفعة.', icon: Trophy, color: 'var(--gold)' },
]

function LiveQuizPreview() {
  const [picked, setPicked] = useState(1)
  const choices = [
    { key: 'A', text: 'Left anterior descending (LAD)' },
    { key: 'B', text: 'Right coronary artery (RCA)' },
    { key: 'C', text: 'Left circumflex artery (LCx)' },
    { key: 'D', text: 'Left main coronary artery' },
  ]

  return (
    <div style={{
      background: 'var(--paper-2)',
      border: '1px solid var(--rule)',
      borderRadius: 'var(--r-lg)',
      boxShadow: 'var(--shadow-3)',
      overflow: 'hidden',
      width: '100%',
      maxWidth: 460,
      margin: '0 auto',
    }}>
      {/* Top Preview Bar */}
      <div style={{
        padding: '12px 16px',
        background: 'var(--ink)',
        color: 'var(--paper)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            width: 8, height: 8, borderRadius: '50%', background: '#4ADE80',
            boxShadow: '0 0 0 3px rgba(74, 222, 128, 0.25)',
          }} />
          <span style={{ fontSize: 12, fontWeight: 700 }}>مباشر · Cardiology Block 62</span>
        </div>
        <span dir="ltr" style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 700,
          background: 'rgba(255,255,255,0.14)', padding: '3px 8px', borderRadius: 'var(--r-full)',
        }}>
          <Clock size={12} /> 18s
        </span>
      </div>

      {/* Timer Strip */}
      <div style={{ height: 4, background: 'var(--paper-3)' }}>
        <div style={{ width: '62%', height: '100%', background: 'var(--burgundy)', borderRadius: '0 99px 99px 0' }} />
      </div>

      {/* Question Body */}
      <div style={{ padding: '18px 18px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div dir="ltr" style={{ textAlign: 'left' }}>
          <span style={{
            fontFamily: 'var(--mono)', fontSize: 10.5, fontWeight: 700,
            color: 'var(--navy)', letterSpacing: '0.06em',
          }}>
            Q 3 / 10 · INTERNAL MEDICINE
          </span>
          <p style={{
            fontFamily: 'var(--serif)', fontSize: 14.5, fontWeight: 600,
            color: 'var(--ink)', lineHeight: 1.55, margin: '6px 0 0',
          }}>
            A 58-year-old man presents with chest pain. ECG shows ST-elevation in leads II, III, and aVF. Most likely occluded artery?
          </p>
        </div>

        {/* Interactive Sample Choices */}
        <div dir="ltr" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {choices.map((c, idx) => {
            const isPicked = picked === idx
            const isCorrect = idx === 1
            const activeTone = isPicked
              ? (isCorrect ? 'var(--success)' : 'var(--alert)')
              : 'var(--rule)'
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setPicked(idx)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 12px', borderRadius: 'var(--r-sm)',
                  border: `1.5px solid ${activeTone}`,
                  background: isPicked
                    ? `color-mix(in srgb, ${activeTone} 10%, var(--paper-2))`
                    : 'var(--paper)',
                  cursor: 'pointer', textAlign: 'left',
                  transition: 'all 150ms var(--ease-out)',
                }}
              >
                <span style={{
                  width: 26, height: 26, borderRadius: 'var(--r-xs)', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700,
                  background: isPicked ? activeTone : 'var(--paper-2)',
                  color: isPicked ? '#FFFFFF' : 'var(--ink-2)',
                  border: isPicked ? 'none' : '1px solid var(--rule)',
                }}>
                  {c.key}
                </span>
                <span style={{
                  flex: 1, fontFamily: 'var(--serif)', fontSize: 13, fontWeight: 600,
                  color: 'var(--ink)',
                }}>
                  {c.text}
                </span>
                {isPicked && isCorrect && <CheckCircle2 size={16} style={{ color: 'var(--success)', flexShrink: 0 }} />}
              </button>
            )
          })}
        </div>

        {/* Mini Standings Footer */}
        <div style={{
          paddingTop: 10, borderTop: '1px solid var(--rule)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12,
        }}>
          <span style={{ color: 'var(--ink-3)', fontWeight: 500 }}>جرّب تختار إجابة ↑</span>
          <span style={{ fontWeight: 700, color: 'var(--burgundy)' }}>+200 نقطة للأسرع</span>
        </div>
      </div>
    </div>
  )
}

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
    <div className="ar" dir="rtl" style={{
      minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)',
      display: 'flex', flexDirection: 'column', fontFamily: 'var(--arabic)',
    }}>

      {/* Sticky Clean Navbar */}
      <header className="mr-masthead">
        <BrandMark />
        <div className="mr-masthead-side" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="tag tag-ghost">جامعة الأزهر · دفعة 62</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mr-container" style={{
        flex: 1,
        paddingTop: 'clamp(28px, 5vw, 56px)',
        paddingBottom: 96,
        display: 'flex',
        flexDirection: 'column',
        gap: 'clamp(36px, 5vw, 56px)',
      }}>

        {/* Split Hero: Copy + CTA (right) / Live Interactive Quiz Preview (left) */}
        <section style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))',
          alignItems: 'center',
          gap: 'clamp(28px, 5vw, 56px)',
        }}>
          {/* Copy + Auth */}
          <div className="mr-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="tag tag-burgundy">مشروع دكتور · مجاني للطلبة</span>
            </div>

            <h1 style={{
              fontFamily: 'var(--arabic)',
              fontSize: 'clamp(30px, 5.2vw, 48px)',
              fontWeight: 800,
              lineHeight: 1.22,
              letterSpacing: '-0.01em',
              margin: 0,
              color: 'var(--ink)',
            }}>
              ذاكر الطب بطريقة<br />
              <span style={{ color: 'var(--burgundy)' }}>فيها تحدّي حقيقي.</span>
            </h1>

            <p style={{
              fontSize: 'clamp(14.5px, 1.7vw, 16.5px)',
              color: 'var(--ink-2)',
              lineHeight: 1.8,
              maxWidth: 480,
              margin: 0,
            }}>
              ادخل غرف مسابقات مباشرة مع دفعتك، افتح تحدي 1v1 مع زميلك، أو نافس في بطولات خروج المغلوب بأسئلة طبية عربية وإنجليزية وصور إكلينيكية.
            </p>

            {/* Auth Control */}
            <div style={{ maxWidth: 340, width: '100%', paddingTop: 6 }}>
              {!initialized && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0', color: 'var(--ink-3)' }}>
                  <span style={{
                    display: 'inline-block', width: 16, height: 16,
                    border: '2px solid var(--rule)', borderTopColor: 'var(--burgundy)',
                    borderRadius: '50%', animation: 'mr-spin 1s linear infinite',
                  }} />
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>جاري التحميل...</span>
                </div>
              )}

              {initialized && !session && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <GoogleSignInButton />
                  <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: 0 }}>
                    دخول فوري بحساب جوجل · بدون تسجيل أو كلمات سر
                  </p>
                </div>
              )}

              {initialized && session && !profile && (
                <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <span className="tag tag-alert" style={{ alignSelf: 'flex-start' }}>
                    {isRetrying ? 'جاري المحاولة...' : 'تعذّر تحميل بيانات الحساب'}
                  </span>
                  <button onClick={handleRetry} disabled={isRetrying} className="btn btn-solid">
                    إعادة المحاولة
                  </button>
                  <button onClick={handleSignOut} disabled={isRetrying} className="btn btn-soft btn-sm" style={{ color: 'var(--alert)' }}>
                    تسجيل الخروج
                  </button>
                </div>
              )}

              {initialized && session && profile && (
                <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: '50%',
                      border: '2px solid var(--burgundy)', overflow: 'hidden',
                      background: 'var(--paper-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      {profile.avatar_url
                        ? <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--ink)' }}>
                            {(profile.display_name || '?').slice(0, 2).toUpperCase()}
                          </span>
                      }
                    </div>
                    <div>
                      <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)', margin: 0 }}>{profile.display_name}</p>
                      <span className={roleTagClass} style={{ marginTop: 4, fontSize: 10.5 }}>{roleLabel}</span>
                    </div>
                  </div>
                  <Link to={dashPath} className="btn btn-burgundy btn-lg" style={{ width: '100%' }}>
                    {dashLabel}
                    <ArrowLeft size={17} />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Preview Card */}
          <div className="mr-fade-up mr-fade-up-1">
            <LiveQuizPreview />
          </div>
        </section>

        {/* 3 Modes Section */}
        <section className="mr-fade-up mr-fade-up-2" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h2 style={{ fontSize: 'clamp(20px, 3vw, 24px)', fontWeight: 700, margin: 0, color: 'var(--ink)' }}>
              3 أنماط لعب تناسبك
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--ink-3)', margin: '4px 0 0' }}>
              سواء مراجعة سريعة مع صاحبك أو بطولة رسمية للدفعة كلها.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 16 }}>
            {STEPS.map((s) => {
              const Icon = s.icon
              return (
                <div key={s.num} className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{
                      width: 42, height: 42, borderRadius: 'var(--r-sm)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: `color-mix(in srgb, ${s.color} 12%, transparent)`,
                      color: s.color,
                    }}>
                      <Icon size={21} />
                    </div>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, color: 'var(--ink-4)' }}>
                      {s.num}
                    </span>
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--ink)' }}>{s.title}</h3>
                  <p style={{ fontSize: 13.5, color: 'var(--ink-3)', lineHeight: 1.7, margin: 0 }}>{s.desc}</p>
                </div>
              )
            })}
          </div>
        </section>

      </main>

      <footer className="rule mr-footer-safe" style={{
        padding: '16px clamp(16px, 3vw, 28px)',
        display: 'flex', flexWrap: 'wrap',
        justifyContent: 'space-between', alignItems: 'center', gap: 8,
        background: 'var(--paper-2)',
      }}>
        <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>Med Royale · جامعة الأزهر — كلية الطب (دفعة 62)</span>
        <span className="folio">EST. 2025</span>
      </footer>
    </div>
  )
}
