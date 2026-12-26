import React from 'react'
import { Volume2, VolumeX, Play, X, Sliders, Sparkles, Bell, Trophy, ShieldAlert, CheckCircle, XCircle, Clock } from 'lucide-react'
import { useSoundStore } from '../../stores/soundStore'
import { soundManager } from '../../utils/soundManager'

export default function SoundPreviewModal() {
  const { soundEnabled, sfxVolume, isSoundModalOpen, toggleSound, setVolume, closeSoundModal } = useSoundStore()

  if (!isSoundModalOpen) return null

  const soundCatalog = [
    {
      id: 'match_alert',
      nameAr: 'تنبيه استدعاء للمباراة',
      desc: 'صوت تنبيه عند استدعائك للعب مباراتك في شجرة البطولة',
      icon: Bell,
      tone: 'var(--gold)',
      play: () => soundManager.playMatchAlert(),
    },
    {
      id: 'stage_start',
      nameAr: 'بداية مرحلة جديدة',
      desc: 'صوت حماسي عند الانتقال لمرحلة ربع/نصف النهائي أو النهائي',
      icon: Sparkles,
      tone: 'var(--navy)',
      play: () => soundManager.playStageStart(),
    },
    {
      id: 'correct',
      nameAr: 'إجابة صحيحة',
      desc: 'صوت احتفالي ناعم عند اختيار الإجابة الصحيحة',
      icon: CheckCircle,
      tone: 'var(--success)',
      play: () => soundManager.playCorrect(),
    },
    {
      id: 'wrong',
      nameAr: 'إجابة خاطئة',
      desc: 'نغمة تنبيه منخفضة عند الإجابة الخاطئة',
      icon: XCircle,
      tone: 'var(--alert)',
      play: () => soundManager.playWrong(),
    },
    {
      id: 'victory',
      nameAr: 'نغمة الفوز والتتويج',
      desc: 'موسيقى تتويج بطل البطولة أو فائز الدويل',
      icon: Trophy,
      tone: 'var(--gold)',
      play: () => soundManager.playVictory(),
    },
    {
      id: 'defeat',
      nameAr: 'نغمة الخسارة / المغادرة',
      desc: 'صوت عند الإقصاء أو خسارة الدويل',
      icon: ShieldAlert,
      tone: 'var(--burgundy)',
      play: () => soundManager.playDefeat(),
    },
    {
      id: 'tick',
      nameAr: 'تكتكة الثواني الأخيرة',
      desc: 'تكتكة سريعة في آخر 5 ثوانٍ من السؤال',
      icon: Clock,
      tone: 'var(--navy)',
      play: () => soundManager.playTick(),
    },
  ]

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16, background: 'rgba(20, 18, 14, 0.55)', backdropFilter: 'blur(4px)',
      }}
      dir="rtl"
      onClick={closeSoundModal}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative', width: '100%', maxWidth: 640,
          background: 'var(--paper)', color: 'var(--ink)',
          border: '1px solid var(--rule-strong)', borderTop: '3px double var(--rule-strong)',
          borderRadius: 'var(--r-sm)', boxShadow: 'var(--shadow-3)',
          overflow: 'hidden', display: 'flex', flexDirection: 'column', maxHeight: '90svh',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          padding: '16px 20px', borderBottom: '1px solid var(--rule)', background: 'var(--paper-2)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 'var(--r-sm)',
              border: '1px solid var(--burgundy)',
              background: 'color-mix(in srgb, var(--burgundy) 10%, var(--paper))',
              color: 'var(--burgundy)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <Sliders size={18} />
            </div>
            <div>
              <h2 className="ar" style={{ fontFamily: 'var(--serif)', fontSize: 18, fontWeight: 500, margin: 0, color: 'var(--ink)' }}>
                معاينة المؤثرات الصوتية
              </h2>
              <p className="ar" style={{ fontSize: 12, color: 'var(--ink-3)', margin: '2px 0 0' }}>
                استمع لجميع المؤثرات واضبط مستوى الصوت
              </p>
            </div>
          </div>
          <button
            onClick={closeSoundModal}
            aria-label="إغلاق"
            style={{
              width: 36, height: 36, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              background: 'transparent', border: '1px solid var(--rule)', borderRadius: 'var(--r-sm)',
              color: 'var(--ink-3)', cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Global Controls */}
        <div style={{
          padding: '14px 20px', borderBottom: '1px solid var(--rule)',
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          background: 'var(--paper)',
        }}>
          <button
            onClick={() => {
              toggleSound()
              soundManager.playButtonClick()
            }}
            className="ar"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '9px 14px', borderRadius: 'var(--r-sm)', cursor: 'pointer',
              fontSize: 13, fontWeight: 600, fontFamily: 'var(--arabic)',
              border: `1px solid ${soundEnabled ? 'var(--success)' : 'var(--alert)'}`,
              background: soundEnabled
                ? 'color-mix(in srgb, var(--success) 10%, var(--paper))'
                : 'color-mix(in srgb, var(--alert) 10%, var(--paper))',
              color: soundEnabled ? 'var(--success)' : 'var(--alert)',
            }}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            <span>{soundEnabled ? 'المؤثرات مفعلة' : 'المؤثرات مكتومة'}</span>
          </button>

          <div style={{
            display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 200px', maxWidth: 260,
            background: 'var(--paper-2)', padding: '8px 12px',
            border: '1px solid var(--rule)', borderRadius: 'var(--r-sm)',
          }}>
            <Volume2 size={15} style={{ color: 'var(--ink-3)', flexShrink: 0 }} />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={sfxVolume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              disabled={!soundEnabled}
              style={{ width: '100%', accentColor: 'var(--burgundy)', cursor: soundEnabled ? 'pointer' : 'not-allowed' }}
            />
            <span dir="ltr" style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-2)', minWidth: 34, textAlign: 'left' }}>
              {Math.round(sfxVolume * 100)}%
            </span>
          </div>
        </div>

        {/* Sound Catalog */}
        <div style={{ padding: '16px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p className="ar" style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 4 }}>
            اضغط على تجربة للاستماع للمؤثر:
          </p>

          {soundCatalog.map((sound) => {
            const Icon = sound.icon
            return (
              <div
                key={sound.id}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
                  padding: '12px 14px', background: 'var(--paper-2)',
                  border: '1px solid var(--rule)', borderRadius: 'var(--r-sm)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 180 }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: 'var(--r-xs)', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: `1px solid ${sound.tone}`,
                    background: `color-mix(in srgb, ${sound.tone} 10%, var(--paper))`,
                    color: sound.tone,
                  }}>
                    <Icon size={16} />
                  </div>
                  <div>
                    <h4 className="ar" style={{ fontSize: 13.5, fontWeight: 600, margin: 0, color: 'var(--ink)' }}>
                      {sound.nameAr}
                    </h4>
                    <p className="ar" style={{ fontSize: 11.5, color: 'var(--ink-3)', margin: '2px 0 0' }}>
                      {sound.desc}
                    </p>
                  </div>
                </div>

                <button
                  onClick={sound.play}
                  disabled={!soundEnabled}
                  className="btn btn-soft btn-sm ar"
                  style={{
                    opacity: soundEnabled ? 1 : 0.45,
                    cursor: soundEnabled ? 'pointer' : 'not-allowed',
                    fontFamily: 'var(--arabic)',
                  }}
                >
                  <Play size={12} fill="currentColor" />
                  <span>تجربة</span>
                </button>
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div style={{
          padding: '12px 20px', borderTop: '1px solid var(--rule)', background: 'var(--paper-2)',
          display: 'flex', justifyContent: 'flex-end',
        }}>
          <button onClick={closeSoundModal} className="btn btn-solid btn-sm ar" style={{ fontFamily: 'var(--arabic)' }}>
            تم / إغلاق
          </button>
        </div>
      </div>
    </div>
  )
}
