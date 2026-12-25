import { deckRepository } from '../../repositories/deckRepository'

import { authService } from '../../services/authService'
import { storageService } from '../../services/storageService'
import { useState, useRef } from 'react'


import { useAuth } from '../../hooks/useAuth'
import { Loader2 } from 'lucide-react'

const PROCESS_ENDPOINT = '/api/process'

export default function FileUploadButton({ onUploadSuccess }) {
  const [loading, setLoading]   = useState(false)
  const [progress, setProgress] = useState('')
  const fileInputRef            = useRef(null)
  const { session }             = useAuth()

  const handleFileChange = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!session) {
      alert('يجب تسجيل الدخول أولاً لرفع الملفات.')
      return
    }

    setLoading(true)
    setProgress('جاري رفع الملف...')

    try {
      const sourceRef = await storageService.upload({ path: `question_sources/${session.uid}/${crypto.randomUUID()}_${file.name}`, file })
      const idToken = await authService.accessToken()
      const formData = new FormData()
      formData.append('file', file)
      setProgress('Gemini بيحلل الملف...')

      const res = await fetch(PROCESS_ENDPOINT, {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
        body: formData,
      })

      if (!res.ok) {
        let detail = `Server error ${res.status}`
        try { const errJson = await res.json(); detail = errJson.detail || detail } catch { /* ignore non-JSON body */ }
        throw new Error(detail)
      }

      const data = await res.json()
      if (!data.title || !Array.isArray(data.questions) || data.questions.length === 0)
        throw new Error('الـ AI مرجعش أسئلة صالحة — تأكد إن الملف فيه MCQs')

      setProgress('جاري الحفظ...')
      await deckRepository.create( {
        host_id:         session.uid,
        title:           data.title,
        questions:       data,
        question_count:  data.questions.length,
        source_type:     'ai',
        source_filename: file.name,
        source_file_url: sourceRef,
        created_at:      undefined,
      })

      onUploadSuccess()
    } catch (err) {
      console.error('[FileUploadButton]', err)
      alert('خطأ: ' + err.message)
    } finally {
      setLoading(false)
      setProgress('')
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div>
      <input
        type="file"
        accept=".pdf,.pptx,.ppt,.docx,.doc,image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        onClick={() => fileInputRef.current.click()}
        disabled={loading}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '10px 20px',
          background: loading ? 'var(--paper-2)' : 'var(--ink)',
          color: loading ? 'var(--ink-3)' : 'var(--paper)',
          border: '1px solid var(--ink)',
          borderRadius: 4, cursor: loading ? 'not-allowed' : 'pointer',
          fontFamily: 'var(--sans)', fontWeight: 500, fontSize: 14,
          letterSpacing: '0.01em', transition: 'all 150ms',
          opacity: loading ? 0.7 : 1,
        }}
      >
        {loading
          ? <><Loader2 size={14} className="animate-spin" /><span style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{progress || 'جاري...'}</span></>
          : 'Upload Bank (PDF / PPTX / صورة)'
        }
      </button>
    </div>
  )
}
