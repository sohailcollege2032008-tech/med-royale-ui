import React from 'react'
import { Volume2, VolumeX, Sliders } from 'lucide-react'
import { useSoundStore } from '../../stores/soundStore'
import { soundManager } from '../../utils/soundManager'

export default function SoundToggle({ className = '', showPreviewBtn = true }) {
  const { soundEnabled, toggleSound, openSoundModal } = useSoundStore()

  return (
    <div className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {/* Quick Mute/Unmute Button */}
      <button
        onClick={() => {
          toggleSound()
          soundManager.playButtonClick()
        }}
        title={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
        aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
        style={{
          width: 32,
          height: 32,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 'var(--r-sm)',
          border: `1px solid ${soundEnabled ? 'var(--rule)' : 'var(--alert)'}`,
          background: soundEnabled
            ? 'var(--paper-2)'
            : 'color-mix(in srgb, var(--alert) 10%, var(--paper))',
          color: soundEnabled ? 'var(--ink-2)' : 'var(--alert)',
          cursor: 'pointer',
          transition: 'all 150ms var(--ease-out)',
        }}
      >
        {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
      </button>

      {/* Sound Settings & Preview Button */}
      {showPreviewBtn && (
        <button
          onClick={() => {
            soundManager.playButtonClick()
            openSoundModal()
          }}
          title="معاينة وتجربة المؤثرات الصوتية"
          aria-label="إعدادات ومعاينة الصوت"
          style={{
            width: 32,
            height: 32,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 'var(--r-sm)',
            border: '1px solid var(--rule)',
            background: 'var(--paper-2)',
            color: 'var(--ink-3)',
            cursor: 'pointer',
            transition: 'all 150ms var(--ease-out)',
          }}
        >
          <Sliders size={14} />
        </button>
      )}
    </div>
  )
}
