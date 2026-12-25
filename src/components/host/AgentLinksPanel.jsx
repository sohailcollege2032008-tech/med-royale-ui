import { useEffect, useState } from 'react'
import { api, idPath } from '../../services/apiClient'

// The link is shown once, right after creation; the server keeps only its hash.
const mcpUrl = (token) =>
  `${(import.meta.env.VITE_GAME_API_URL || '').replace(/\/$/, '')}/mcp/${token}`

const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString('ar-EG') : '—')

export default function AgentLinksPanel() {
  const [links, setLinks] = useState([])
  const [fresh, setFresh] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const load = () =>
    api('/v1/agent-links')
      .then((r) => setLinks(r.items || []))
      .catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const create = async () => {
    setBusy(true); setError(''); setCopied(false)
    try {
      const r = await api('/v1/agent-links', { method: 'POST', body: { label: 'AI agent ' + new Date().toLocaleDateString('ar-EG') } })
      setFresh(mcpUrl(r.token))
      await load()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  const revoke = async (id) => {
    if (!window.confirm('إلغاء اللينك ده؟ أي AI agent بيستخدمه هيفقد الوصول فورًا.')) return
    try { await api(`/v1/agent-links/${idPath(id)}/revoke`, { method: 'POST', body: {} }); await load() }
    catch (e) { setError(e.message) }
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(fresh); setCopied(true) } catch { setCopied(false) }
  }

  const active = links.filter((l) => !l.revoked_at && new Date(l.expires_at) > new Date())

  return (
    <div dir="rtl" style={{ border: '1px solid var(--rule)', borderBottomWidth: 3, marginBottom: 24 }}>
      <div style={{ borderBottom: '1px solid var(--rule)', padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 24, color: 'var(--ink)', margin: 0 }}>AI Agent (MCP)</h2>
          <p style={{ margin: '6px 0 0', color: 'var(--ink-soft, var(--ink))', opacity: 0.75, fontSize: 14 }}>
            ادّي اللينك لأي AI agent زي Claude أو ChatGPT، وهو يعمل بنوك وبطولات ويديرها بدالك بنفس صلاحياتك.
          </p>
        </div>
        <button onClick={create} disabled={busy} style={{
          padding: '12px 24px', border: 'none', background: 'var(--ink)', color: 'var(--paper)', cursor: busy ? 'wait' : 'pointer',
          fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, letterSpacing: '0.12em',
        }}>{busy ? '…' : 'لينك جديد'}</button>
      </div>

      {fresh && (
        <div style={{ padding: 20, borderBottom: '1px solid var(--rule)', background: 'color-mix(in srgb, var(--gold) 10%, var(--paper))' }}>
          <div style={{ fontSize: 14, marginBottom: 8, color: 'var(--ink)' }}>
            انسخه دلوقتي، مش هيظهر تاني. اللي معاه اللينك يقدر يعمل اللي إنت تقدر تعمله، فمتنشروش.
          </div>
          <div dir="ltr" style={{ display: 'flex', gap: 8 }}>
            <input readOnly value={fresh} onFocus={(e) => e.target.select()} style={{
              flex: 1, minWidth: 0, padding: '10px 12px', fontFamily: 'var(--mono)', fontSize: 12,
              border: '1px solid var(--rule)', background: 'var(--paper)', color: 'var(--ink)',
            }} />
            <button onClick={copy} style={{ padding: '10px 16px', border: '1px solid var(--ink)', background: 'transparent', color: 'var(--ink)', cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: 12 }}>
              {copied ? 'اتنسخ ✓' : 'نسخ'}
            </button>
          </div>
        </div>
      )}

      {error && <div style={{ padding: '12px 20px', color: 'var(--red, #b3261e)', fontSize: 14 }}>{error}</div>}

      {active.length > 0 && (
        <div>
          {active.map((l) => (
            <div key={l.id} style={{ padding: '12px 20px', borderTop: '1px solid var(--rule)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontSize: 14 }}>
              <span style={{ color: 'var(--ink)' }}>
                {l.label} · آخر استخدام: {fmt(l.last_used_at)} · ينتهي: {fmt(l.expires_at)}
              </span>
              <button onClick={() => revoke(l.id)} style={{ padding: '6px 14px', border: '1px solid var(--red, #b3261e)', background: 'transparent', color: 'var(--red, #b3261e)', cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: 11 }}>
                إلغاء
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
