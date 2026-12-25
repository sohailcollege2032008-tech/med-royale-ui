import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Clock, Loader2, MousePointerClick, RefreshCw, Users } from 'lucide-react'
import { ownerAnalyticsService } from '../../services/analyticsService'

const FUNNEL_LABELS = {
  visited: 'زار الموقع',
  login_started: 'بدأ تسجيل الدخول',
  signed_in: 'سجّل الدخول',
  after_login: 'وصل للداشبورد',
  tried_join: 'حاول الانضمام',
  joined: 'انضم بنجاح',
  in_game: 'دخل اللعبة',
  answered: 'أرسل إجابة',
}

const EVENT_LABELS = {
  api_error: 'خطأ API',
  api_failed: 'فشل اتصال API',
  api_slow: 'API بطيء',
  js_error: 'خطأ JavaScript',
  error_boundary: 'انهيار صفحة',
  auth_error: 'خطأ دخول',
  live_load_failed: 'فشل تحديث مباشر',
  live_disconnect: 'انقطاع مباشر',
  join_rejected: 'طلب انضمام مرفوض',
}

const PAGE_LABELS = {
  page_view: 'فتح صفحة',
  page_leave: 'غادر الصفحة',
  session_start: 'بدأ الجلسة',
  app_ready: 'تحميل التطبيق',
  connection_change: 'حالة الاتصال',
  login_clicked: 'ضغط تسجيل الدخول',
  login_callback: 'رجوع من جوجل',
  join_code_preview: 'جرّب كود غرفة',
  join_submit: 'أرسل طلب انضمام',
  join_rejected: 'انضمام مرفوض',
  answer_result: 'أرسل إجابة',
  duel_created: 'أنشأ تحدي',
  duel_joined: 'انضم لتحدي',
  room_created: 'أنشأ غرفة',
  tournament_created: 'أنشأ بطولة',
  tournament_join_submit: 'سجّل في بطولة',
  auth_resolved: 'تم تحديد الحساب',
}

function num(value) {
  return Number(value || 0).toLocaleString('en-US')
}

function fmtTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function idleText(seconds) {
  const s = Number(seconds || 0)
  if (s < 60) return `${s} ث`
  if (s < 3600) return `${Math.floor(s / 60)} د`
  if (s < 86400) return `${Math.floor(s / 3600)} س ${Math.floor((s % 3600) / 60)} د`
  return `${Math.floor(s / 86400)} يوم`
}

function propsLine(props) {
  if (!props || typeof props !== 'object') return ''
  return Object.entries(props)
    .map(([key, value]) => `${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`)
    .join(' · ')
}

function Stat({ label, value, icon: Icon, tone }) {
  return (
    <div style={{
      border: '1px solid var(--rule)', borderTop: `2px solid ${tone || 'var(--ink)'}`,
      background: 'var(--paper)', padding: '14px 16px', minWidth: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        {Icon && <Icon size={14} style={{ color: tone || 'var(--ink-3)' }} />}
        <span className="folio" style={{ color: 'var(--ink-3)', letterSpacing: '0.12em' }}>{label}</span>
      </div>
      <div style={{ fontFamily: 'var(--serif)', fontSize: 28, fontWeight: 500, color: 'var(--ink)', lineHeight: 1 }}>
        {value}
      </div>
    </div>
  )
}

function Section({ title, note, children, style }) {
  return (
    <section style={{ marginTop: 34, ...style }}>
      <div style={{
        display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
        borderBottom: '2px solid var(--ink)', paddingBottom: 8, marginBottom: 14, gap: 12, flexWrap: 'wrap',
      }}>
        <h2 style={{ fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 21, margin: 0, color: 'var(--ink)' }}>{title}</h2>
        {note && <span className="ar" style={{ fontSize: 12, color: 'var(--ink-4)' }}>{note}</span>}
      </div>
      {children}
    </section>
  )
}

const TH = { padding: '8px 10px', textAlign: 'right', fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.08em', color: 'var(--ink-3)', borderBottom: '1px solid var(--rule)', fontWeight: 400, whiteSpace: 'nowrap' }
const TD = { padding: '9px 10px', textAlign: 'right', fontSize: 12.5, color: 'var(--ink-2)', borderBottom: '1px solid var(--rule)', verticalAlign: 'top' }

export default function OwnerAnalytics() {
  const [days, setDays] = useState(7)
  const [overview, setOverview] = useState(null)
  const [sessions, setSessions] = useState([])
  const [errorsOnly, setErrorsOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const requestTurn = useRef(0)

  const load = useCallback(async () => {
    const turn = ++requestTurn.current
    try {
      const [summary, list] = await Promise.all([
        ownerAnalyticsService.overview(days),
        ownerAnalyticsService.sessions(Math.min(days, 7), 80, errorsOnly),
      ])
      if (turn !== requestTurn.current) return
      setOverview(summary)
      setSessions(list.items || [])
      setError(null)
    } catch (err) {
      if (turn === requestTurn.current) setError(err.message || 'تعذر تحميل التحليلات')
    } finally {
      if (turn === requestTurn.current) setLoading(false)
    }
  }, [days, errorsOnly])

  useEffect(() => { setLoading(true); load() }, [load])
  useEffect(() => {
    const timer = setInterval(load, 30000)
    return () => clearInterval(timer)
  }, [load])

  const openSession = useCallback(async (id) => {
    setSelectedId(id)
    setDetail(null)
    setDetailLoading(true)
    try {
      setDetail(await ownerAnalyticsService.session(id))
    } catch (err) {
      setDetail({ error: err.message || 'تعذر تحميل تفاصيل الجلسة' })
    } finally {
      setDetailLoading(false)
    }
  }, [])

  const totals = overview?.totals || {}
  const funnel = overview?.funnel || []
  const funnelMax = Math.max(1, funnel[0]?.sessions || 1)

  return (
    <div className="paper-grain" dir="rtl" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', paddingBottom: 70 }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 22px' }}>

        {/* Masthead */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap',
          padding: '24px 0 16px', borderBottom: '3px double var(--rule-strong)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
              <circle cx="18" cy="18" r="17" stroke="var(--ink)" strokeWidth="1.5" />
              <text x="18" y="23" textAnchor="middle" style={{ fontFamily: 'var(--serif)', fontSize: 13, fontWeight: 500, fill: 'var(--ink)' }}>MR</text>
            </svg>
            <div>
              <p className="folio" style={{ margin: 0, color: 'var(--ink-4)' }}>OWNER · MONITORING</p>
              <h1 className="ar" style={{ fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 24, margin: 0 }}>تحليلات الموقع والأخطاء</h1>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/owner/dashboard" className="ar" style={{ fontSize: 12, color: 'var(--ink-3)', textDecoration: 'none', borderBottom: '1px solid var(--rule)', paddingBottom: 1 }}>لوحة المالك</Link>
            <Link to="/owner/logs" className="ar" style={{ fontSize: 12, color: 'var(--ink-3)', textDecoration: 'none', borderBottom: '1px solid var(--rule)', paddingBottom: 1 }}>سجل الجيمات</Link>
            <button
              onClick={() => { setLoading(true); load() }}
              disabled={loading}
              className="ar"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px',
                background: 'var(--ink)', color: 'var(--paper)', border: '1px solid var(--ink)',
                fontSize: 12, fontWeight: 600, cursor: loading ? 'wait' : 'pointer', borderRadius: 4,
              }}
            >
              {loading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} تحديث
            </button>
          </div>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', paddingTop: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="ar" style={{ fontSize: 12, color: 'var(--ink-3)', marginLeft: 4 }}>الفترة:</span>
            {[1, 7, 30].map(value => (
              <button
                key={value}
                onClick={() => setDays(value)}
                className="ar"
                style={{
                  padding: '5px 14px', fontSize: 12, borderRadius: 3, cursor: 'pointer',
                  border: `1px solid ${days === value ? 'var(--ink)' : 'var(--rule)'}`,
                  background: days === value ? 'var(--ink)' : 'transparent',
                  color: days === value ? 'var(--paper)' : 'var(--ink-2)',
                }}
              >
                {value === 1 ? 'آخر 24 ساعة' : value === 7 ? 'آخر 7 أيام' : 'آخر 30 يوم'}
              </button>
            ))}
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={errorsOnly} onChange={e => setErrorsOnly(e.target.checked)} />
            <span className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>الجلسات اللي حصل فيها أخطاء فقط</span>
          </label>
        </div>

        {error && (
          <div role="alert" className="ar" style={{
            marginTop: 18, padding: '12px 16px', border: '1px solid var(--alert)',
            background: 'rgba(180,48,57,0.06)', color: 'var(--alert)', fontSize: 13,
          }}>
            {error}
          </div>
        )}

        {!overview && loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '48px 0', color: 'var(--ink-3)' }}>
            <Loader2 size={16} className="animate-spin" /><span className="ar" style={{ fontSize: 13 }}>جاري تحميل التحليلات…</span>
          </div>
        )}

        {overview && (
          <>
            {/* Summary cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 20 }}>
              <Stat label="الجلسات" value={num(totals.sessions)} icon={Users} />
              <Stat label="زوار مميزون" value={num(totals.visitors)} icon={Users} />
              <Stat label="مشاهدات الصفحات" value={num(totals.page_views)} icon={MousePointerClick} />
              <Stat label="حسابات مسجلة" value={num(totals.profiles)} icon={Users} />
              <Stat label="أخطاء" value={num(totals.errors)} icon={AlertTriangle} tone="var(--alert)" />
              <Stat label="طلبات بطيئة" value={num(totals.slow_calls)} icon={Clock} tone="var(--gold)" />
              <Stat label="جلسات النهارده" value={num(totals.sessions_today)} icon={Users} tone="var(--navy)" />
            </div>

            {/* Funnel */}
            <Section title="رحلة اللاعب — وصلوا لفين؟" note={`عدد الجلسات المميزة في آخر ${days === 1 ? '24 ساعة' : days === 7 ? '7 أيام' : '30 يوم'}`}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {funnel.map((step, index) => {
                  const previous = index > 0 ? funnel[index - 1].sessions : step.sessions
                  const drop = index > 0 && previous > 0 ? Math.round((step.sessions / previous) * 100) : null
                  const width = Math.max(2, Math.round((step.sessions / funnelMax) * 100))
                  return (
                    <div key={step.step} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span className="ar" style={{ width: 150, fontSize: 12.5, color: 'var(--ink-2)', flexShrink: 0 }}>{FUNNEL_LABELS[step.step] || step.step}</span>
                      <div style={{ flex: 1, height: 22, background: 'var(--paper-2)', border: '1px solid var(--rule)', position: 'relative' }}>
                        <div style={{
                          position: 'absolute', inset: 0, width: `${width}%`,
                          background: index === 0 ? 'var(--ink)' : 'var(--burgundy)', opacity: 0.82,
                          transition: 'width 300ms',
                        }} />
                      </div>
                      <span style={{ width: 46, fontSize: 13, fontWeight: 700, fontFamily: 'var(--mono)', color: 'var(--ink)', textAlign: 'left', flexShrink: 0 }}>{num(step.sessions)}</span>
                      <span className="ar" style={{ width: 56, fontSize: 11, color: drop !== null && drop < 60 ? 'var(--alert)' : 'var(--ink-4)', textAlign: 'left', flexShrink: 0 }}>
                        {drop === null ? '' : `${drop}%`}
                      </span>
                    </div>
                  )
                })}
              </div>
              <p className="ar" style={{ fontSize: 11.5, color: 'var(--ink-4)', marginTop: 10, lineHeight: 1.7 }}>
                النسبة على اليمين = نسبة اللي كمّلوا من الخطوة اللي قبلها. لو خطوة وقعت فجأة، بص في جدول الأخطاء وتحتها الجلسات.
              </p>
            </Section>

            {/* Errors */}
            <Section title="الأخطاء — إيه اللي عطّل الناس وليه؟" note="اضغط على الجلسة عشان تشوف كل أحداثها بالترتيب">
              {overview.errors?.length ? (
                <div style={{ overflowX: 'auto', border: '1px solid var(--rule)' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
                    <thead>
                      <tr>
                        <th style={TH}>النوع</th><th style={TH}>الصفحة</th><th style={TH}>الطلب / API</th>
                        <th style={TH}>الكود / السبب</th><th style={TH}>المرات</th><th style={TH}>جلسات</th><th style={TH}>آخر مرة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.errors.map((row, index) => (
                        <tr key={`${row.name}-${row.route}-${row.api}-${row.code}-${index}`}>
                          <td style={{ ...TD, color: 'var(--alert)', fontWeight: 600, whiteSpace: 'nowrap' }}>{EVENT_LABELS[row.name] || row.name}</td>
                          <td style={{ ...TD, fontFamily: 'var(--mono)', fontSize: 11 }}>{row.route || '—'}</td>
                          <td style={{ ...TD, fontFamily: 'var(--mono)', fontSize: 11 }}>{row.api || '—'}</td>
                          <td style={{ ...TD, fontFamily: 'var(--mono)', fontSize: 11 }}>{row.code || '—'}</td>
                          <td style={{ ...TD, fontWeight: 700 }}>{num(row.count)}</td>
                          <td style={TD}>{num(row.sessions)}</td>
                          <td style={{ ...TD, whiteSpace: 'nowrap' }}>{fmtTime(row.last_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="ar" style={{ fontSize: 13, color: 'var(--success)', margin: 0 }}>مفيش أخطاء مسجلة في الفترة دي ✓</p>
              )}
            </Section>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginTop: 34 }}>
              {/* Routes */}
              <Section title="أكتر الصفحات" style={{ marginTop: 0 }}>
                <div style={{ overflowX: 'auto', border: '1px solid var(--rule)' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead><tr><th style={TH}>الصفحة</th><th style={TH}>مشاهدات</th><th style={TH}>جلسات</th><th style={TH}>أخطاء</th></tr></thead>
                    <tbody>
                      {(overview.routes || []).map(row => (
                        <tr key={row.route}>
                          <td style={{ ...TD, fontFamily: 'var(--mono)', fontSize: 11 }}>{row.route}</td>
                          <td style={TD}>{num(row.views)}</td>
                          <td style={TD}>{num(row.sessions)}</td>
                          <td style={{ ...TD, color: row.errors ? 'var(--alert)' : 'var(--ink-4)', fontWeight: row.errors ? 700 : 400 }}>{num(row.errors)}</td>
                        </tr>
                      ))}
                      {!overview.routes?.length && <tr><td colSpan={4} style={{ ...TD, textAlign: 'center', color: 'var(--ink-4)' }}>لا توجد بيانات بعد</td></tr>}
                    </tbody>
                  </table>
                </div>
              </Section>

              {/* Slow + events */}
              <Section title="أبطأ الطلبات والحدث الأكثر تكرارًا" style={{ marginTop: 0 }}>
                {overview.slow?.length ? (
                  <div style={{ overflowX: 'auto', border: '1px solid var(--rule)', marginBottom: 16 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead><tr><th style={TH}>API</th><th style={TH}>مرات</th><th style={TH}>متوسط</th><th style={TH}>أقصى</th></tr></thead>
                      <tbody>
                        {overview.slow.map(row => (
                          <tr key={row.api}>
                            <td style={{ ...TD, fontFamily: 'var(--mono)', fontSize: 11 }}>{row.api || '—'}</td>
                            <td style={TD}>{num(row.count)}</td>
                            <td style={TD}>{num(row.avg_ms)} ms</td>
                            <td style={TD}>{num(row.max_ms)} ms</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="ar" style={{ fontSize: 12.5, color: 'var(--ink-4)', margin: '0 0 14px' }}>مفيش طلبات فوق 3 ثواني ✓</p>}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(overview.event_counts || []).slice(0, 12).map(row => (
                    <span key={row.name} className="folio" style={{
                      border: '1px solid var(--rule)', padding: '4px 8px', color: 'var(--ink-3)',
                      fontSize: 10, letterSpacing: '0.04em',
                    }}>
                      {PAGE_LABELS[row.name] || row.name}: {num(row.count)}
                    </span>
                  ))}
                </div>
              </Section>
            </div>

            {/* Sessions */}
            <Section title="آخر الجلسات — كل واحد وقف فين؟" note="اضغط على أي جلسة لعرض الخط الزمني الكامل">
              <div style={{ overflowX: 'auto', border: '1px solid var(--rule)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
                  <thead>
                    <tr>
                      <th style={TH}>آخر نشاط</th><th style={TH}>المستخدم</th><th style={TH}>آخر صفحة</th>
                      <th style={TH}>آخر حدث</th><th style={TH}>أحداث</th><th style={TH}>أخطاء</th>
                      <th style={TH}>بقاله واقف</th><th style={TH}>مدة الجلسة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.map(session => {
                      const active = session.session_id === selectedId
                      const duration = Math.max(0, Math.round((new Date(session.last_at) - new Date(session.started_at)) / 1000))
                      return (
                        <tr
                          key={session.session_id}
                          onClick={() => openSession(session.session_id)}
                          style={{ cursor: 'pointer', background: active ? 'var(--paper-2)' : 'transparent' }}
                        >
                          <td style={{ ...TD, whiteSpace: 'nowrap' }}>{fmtTime(session.last_at)}</td>
                          <td style={{ ...TD, fontWeight: 600 }}>
                            {session.display_name || (session.profile_id ? session.profile_id.slice(0, 14) : 'زائر')}
                            <span className="folio" style={{ display: 'block', color: 'var(--ink-4)', marginTop: 2 }}>{session.role || 'anon'}</span>
                          </td>
                          <td style={{ ...TD, fontFamily: 'var(--mono)', fontSize: 11 }}>{session.last_route || '—'}</td>
                          <td style={TD}>{PAGE_LABELS[session.last_event] || EVENT_LABELS[session.last_event] || session.last_event}</td>
                          <td style={TD}>{num(session.events)}</td>
                          <td style={{ ...TD, color: session.errors ? 'var(--alert)' : 'var(--ink-4)', fontWeight: session.errors ? 700 : 400 }}>{num(session.errors)}</td>
                          <td style={TD}>{idleText(session.idle_seconds)}</td>
                          <td style={TD}>{duration >= 60 ? `${Math.floor(duration / 60)} د ${duration % 60} ث` : `${duration} ث`}</td>
                        </tr>
                      )
                    })}
                    {!sessions.length && (
                      <tr><td colSpan={8} style={{ ...TD, textAlign: 'center', color: 'var(--ink-4)', padding: 24 }}>
                        {loading ? 'جاري التحميل…' : 'مفيش جلسات في الفترة دي'}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Section>

            {/* Session detail */}
            {(selectedId || detailLoading) && (
              <Section title="الخط الزمني للجلسة" note={detail?.profile?.display_name || (detail?.profile?.id ? detail.profile.id.slice(0, 18) : 'زائر')}>
                {detailLoading && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-3)', padding: 12 }}>
                    <Loader2 size={14} className="animate-spin" /><span className="ar" style={{ fontSize: 12 }}>جاري التحميل…</span>
                  </div>
                )}
                {detail?.error && <p className="ar" role="alert" style={{ color: 'var(--alert)', fontSize: 13 }}>{detail.error}</p>}
                {detail && !detail.error && (
                  <div style={{ border: '1px solid var(--rule)', maxHeight: 460, overflowY: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead><tr><th style={TH}>الوقت</th><th style={TH}>الحدث</th><th style={TH}>الصفحة</th><th style={TH}>مدة</th><th style={TH}>تفاصيل</th></tr></thead>
                      <tbody>
                        {(detail.events || []).map(event => {
                          const isError = ['api_error', 'api_failed', 'js_error', 'error_boundary', 'auth_error', 'live_load_failed', 'live_disconnect', 'join_rejected'].includes(event.name)
                          return (
                            <tr key={event.id} style={{ background: isError ? 'rgba(180,48,57,0.05)' : 'transparent' }}>
                              <td style={{ ...TD, whiteSpace: 'nowrap', fontFamily: 'var(--mono)', fontSize: 11 }}>{fmtTime(event.at)}</td>
                              <td style={{ ...TD, fontWeight: 600, color: isError ? 'var(--alert)' : 'var(--ink)' }}>
                                {PAGE_LABELS[event.name] || EVENT_LABELS[event.name] || event.name}
                              </td>
                              <td style={{ ...TD, fontFamily: 'var(--mono)', fontSize: 11 }}>{event.route || '—'}</td>
                              <td style={{ ...TD, whiteSpace: 'nowrap' }}>{event.ms != null ? `${num(event.ms)} ms` : '—'}</td>
                              <td style={{ ...TD, fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-3)', wordBreak: 'break-word' }}>{propsLine(event.props) || '—'}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                    {detail.truncated && (
                      <p className="ar" style={{ padding: '10px 14px', fontSize: 11.5, color: 'var(--ink-4)', margin: 0 }}>الجلسة طويلة — بنعرض أول 500 حدث.</p>
                    )}
                  </div>
                )}
              </Section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
