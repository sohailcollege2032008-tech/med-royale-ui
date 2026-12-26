import React, { useState } from 'react'
import { Volume2, VolumeX, Play, Sliders, Sparkles, Bell, Trophy, ShieldAlert, CheckCircle, XCircle, Clock, RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { soundManager } from '../../utils/soundManager'
import { useSoundStore } from '../../stores/soundStore'

export default function SoundTest() {
  const navigate = useNavigate()
  const { soundEnabled, sfxVolume, toggleSound, setVolume } = useSoundStore()
  const [activePlaying, setActivePlaying] = useState(null)

  const soundCatalog = [
    {
      id: 'correct',
      nameAr: 'إجابة صحيحة (Correct Double-Ding)',
      nameEn: 'Subtle 0.2s Arcade Twin Chime',
      desc: 'صوت إجابة صحيحة ناعم وسريع جداً (0.2 ثانية) خالي من أي مبالغة',
      icon: CheckCircle,
      tone: 'var(--success)',
      play: () => soundManager.playCorrect(),
    },
    {
      id: 'wrong',
      nameAr: 'إجابة خاطئة (Soft Error Thud)',
      nameEn: 'Subtle 0.2s Low Thud',
      desc: 'صوت خطأ خفيف وهادئ (0.2 ثانية) غير مزعج وبدون بوزر قوي',
      icon: XCircle,
      tone: 'var(--alert)',
      play: () => soundManager.playWrong(),
    },
    {
      id: 'match_alert',
      nameAr: 'تنبيه دخول المباراة (Match Notification)',
      nameEn: 'Subtle 0.25s Dual Ring',
      desc: 'نغمة تنبيه ناعمة وأنيقة عند جاهزية المباراة واستدعاء اللاعب',
      icon: Bell,
      tone: 'var(--gold)',
      play: () => soundManager.playMatchAlert(),
    },
    {
      id: 'stage_start',
      nameAr: 'افتتاح الجولات (Stage Start Chime)',
      nameEn: 'Subtle 0.3s Power-Up',
      desc: 'نغمة حماسية خفيفة وسريعة لافتتاح الجولات والمراحل',
      icon: Sparkles,
      tone: 'var(--navy)',
      play: () => soundManager.playStageStart(),
    },
    {
      id: 'victory',
      nameAr: 'نغمة الفوز والتتويج (Victory Chime)',
      nameEn: 'Subtle 0.4s Victory Melody',
      desc: 'نغمة فوز سريعة وهادئة عند تحقيق الفوز بالبطولة أو الدويل',
      icon: Trophy,
      tone: 'var(--gold)',
      play: () => soundManager.playVictory(),
    },
    {
      id: 'defeat',
      nameAr: 'نغمة الخسارة (Defeat Drop)',
      nameEn: 'Subtle 0.25s Minor Cadence',
      desc: 'صوت هادئ جداً عند الإقصاء أو خسارة الدويل',
      icon: ShieldAlert,
      tone: 'var(--burgundy)',
      play: () => soundManager.playDefeat(),
    },
    {
      id: 'tick',
      nameAr: 'تكتكة العداد (Countdown Tap)',
      nameEn: 'Subtle 15ms Wooden Tap',
      desc: 'تكتكة خفيفة في آخر 5 ثوانٍ من السؤال',
      icon: Clock,
      tone: 'var(--navy)',
      play: () => soundManager.playTick(),
    },
    {
      id: 'button_click',
      nameAr: 'نقر الأزرار (UI Click)',
      nameEn: 'Subtle 15ms Switch Click',
      desc: 'صوت ناعم جداً عند الضغط على الأزرار',
      icon: RefreshCw,
      tone: 'var(--ink-2)',
      play: () => soundManager.playButtonClick(),
    },
  ]

  const handlePlaySound = (sound) => {
    setActivePlaying(sound.id)
    sound.play()
    setTimeout(() => setActivePlaying(null), 400)
  }

  return (
    <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', paddingBottom: 64 }} dir="rtl">
      <header className="mr-masthead" dir="ltr">
        <button
          onClick={() => navigate('/')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: 'var(--ink-3)',
          }}
        >
          ← Back
        </button>
        <span className="folio" style={{ color: 'var(--ink)', fontWeight: 600 }}>SFX · STUDIO</span>
        <span className="folio mr-masthead-side">Clean Audio &lt;0.4s</span>
      </header>

      <main className="mr-container" style={{ paddingTop: 28, display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Studio Header & Controls */}
        <section style={{
          border: '1px solid var(--rule)', borderTop: '2px solid var(--rule-strong)',
          background: 'var(--paper-2)', padding: 'clamp(20px, 3vw, 28px)',
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 20,
        }}>
          <div style={{ flex: '1 1 280px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--burgundy)', marginBottom: 8 }}>
              <Sliders size={14} />
              <span className="folio" style={{ color: 'var(--burgundy)' }}>MED ROYALE · SFX STUDIO</span>
            </div>
            <h1 className="ar" style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 'clamp(24px, 4vw, 34px)', margin: 0, lineHeight: 1.2 }}>
              مؤثرات صوتية ناعمة وسريعة
            </h1>
            <p className="ar" style={{ fontSize: 13.5, color: 'var(--ink-3)', marginTop: 8, maxWidth: 520, lineHeight: 1.65 }}>
              تم تنعيم جميع المؤثرات لتكون قصيرة، هادئة، وخفيفة أثناء الجيم والبطولات.
            </p>
          </div>

          <div style={{
            width: '100%', maxWidth: 260, background: 'var(--paper)',
            border: '1px solid var(--rule)', borderRadius: 'var(--r-sm)',
            padding: 16, display: 'flex', flexDirection: 'column', gap: 12,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="ar" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-2)' }}>حالة الصوت</span>
              <button
                onClick={toggleSound}
                className="ar"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '5px 10px', borderRadius: 'var(--r-xs)', cursor: 'pointer',
                  fontSize: 11.5, fontWeight: 600, fontFamily: 'var(--arabic)',
                  border: `1px solid ${soundEnabled ? 'var(--success)' : 'var(--alert)'}`,
                  background: soundEnabled
                    ? 'color-mix(in srgb, var(--success) 10%, var(--paper))'
                    : 'color-mix(in srgb, var(--alert) 10%, var(--paper))',
                  color: soundEnabled ? 'var(--success)' : 'var(--alert)',
                }}
              >
                {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
                <span>{soundEnabled ? 'مفعل' : 'مكتوم'}</span>
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Volume2 size={15} style={{ color: 'var(--ink-3)', flexShrink: 0 }} />
              <input
                type="range" min="0" max="1" step="0.05"
                value={sfxVolume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--burgundy)', cursor: 'pointer' }}
              />
              <span dir="ltr" style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink)', minWidth: 34, textAlign: 'left' }}>
                {Math.round(sfxVolume * 100)}%
              </span>
            </div>
          </div>
        </section>

        {/* Catalog Grid */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
          {soundCatalog.map((sound) => {
            const Icon = sound.icon
            const isPlaying = activePlaying === sound.id
            return (
              <div
                key={sound.id}
                style={{
                  padding: 18, background: 'var(--paper)',
                  border: `1px solid ${isPlaying ? sound.tone : 'var(--rule)'}`,
                  borderBottom: `2px solid ${isPlaying ? sound.tone : 'var(--rule-strong)'}`,
                  borderRadius: 'var(--r-sm)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14,
                  transition: 'border-color 160ms var(--ease-out), background 160ms var(--ease-out)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 'var(--r-xs)', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: `1px solid ${sound.tone}`,
                    background: `color-mix(in srgb, ${sound.tone} 10%, var(--paper))`,
                    color: sound.tone,
                  }}>
                    <Icon size={18} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h3 className="ar" style={{ fontSize: 14.5, fontWeight: 600, margin: 0, color: 'var(--ink)' }}>
                      {sound.nameAr}
                    </h3>
                    <span dir="ltr" className="folio" style={{ display: 'block', marginTop: 3, fontSize: 9 }}>
                      {sound.nameEn}
                    </span>
                    <p className="ar" style={{ fontSize: 12.5, color: 'var(--ink-3)', marginTop: 8, lineHeight: 1.55 }}>
                      {sound.desc}
                    </p>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => handlePlaySound(sound)}
                    className={`btn btn-sm ar ${isPlaying ? 'btn-burgundy' : 'btn-soft'}`}
                    style={{ fontFamily: 'var(--arabic)' }}
                  >
                    <Play size={13} fill="currentColor" />
                    <span>{isPlaying ? 'جاري التشغيل…' : 'تجربة الصوت'}</span>
                  </button>
                </div>
              </div>
            )
          })}
        </section>
      </main>
    </div>
  )
}
