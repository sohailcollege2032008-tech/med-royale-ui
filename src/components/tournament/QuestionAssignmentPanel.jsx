import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import {
  X, Plus, Minus, Lock, Undo2, RotateCcw, Wand2, Search, ChevronDown, ChevronUp,
  AlertTriangle, Shuffle, Eraser, MousePointerClick,
} from 'lucide-react'
import {
  QUESTIONS_PER_MATCH, TOP_CUT_CHOICES, roundsForTopCut, validateRoundAssignments,
  assignedIndices, reshapeAssignments,
} from '../../utils/tournamentUtils'
import { autoDistribute, moveIndices, formatRanges, spreadLeftovers } from '../../utils/roundDistribution'

function getRoundName(round, total) {
  if (round === total)     return 'النهائي'
  if (round === total - 1) return 'نصف النهائي'
  if (round === total - 2) return 'ربع النهائي'
  return `الجولة ${round}`
}

// Why (product): every slot gets its own colour so the bank map shows at a
// glance which number went where, even with 300 questions.
const FFA_COLOR    = '#B08944'
const ROUND_COLORS = ['#2D6A9F', '#7A4FA0', '#2E8B57', '#C0563B', '#1F7A7A', '#A0406A', '#6B7A1F']
const slotColor = (slot) => slot === 'ffa' ? FFA_COLOR : ROUND_COLORS[(Number(slot) - 1) % ROUND_COLORS.length]

const HISTORY_LIMIT = 60

const inputStyle = {
  width: 58, padding: '6px 8px', border: '1px solid var(--rule)', borderRadius: 3,
  background: 'var(--paper)', color: 'var(--ink)', fontFamily: 'var(--mono)', fontSize: 13, textAlign: 'center',
}
const ghostBtn = {
  display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px',
  border: '1px solid var(--rule)', borderRadius: 3, background: 'var(--paper)',
  color: 'var(--ink-2)', fontFamily: 'var(--arabic)', fontSize: 12, cursor: 'pointer',
}
const solidBtn = (bg) => ({
  ...ghostBtn, border: `1px solid ${bg}`, background: bg, color: 'var(--paper)', fontWeight: 600,
})

export default function QuestionAssignmentPanel({
  deckQs         = [],
  roundQuestions = {},
  topCut         = 8,
  totalRounds    = null,   // fixed round count (bracket phase — cap already locked)
  editableTopCut = false,
  lockedRounds   = [],
  ffaLocked      = false,
  onSave,
  onClose,
}) {
  // assignments + cap live together so undo also undoes a cap change.
  const [state, setState]     = useState(() => ({ assignments: null, cap: topCut || 8 }))
  const cap = state.cap
  const roundCount = totalRounds ? Math.max(totalRounds, 1) : roundsForTopCut(cap)
  const rounds = useMemo(() => Array.from({ length: roundCount }, (_, i) => i + 1), [roundCount])
  const slots  = useMemo(() => ['ffa', ...rounds], [rounds])

  const initial = useMemo(() => {
    const init = { ffa: [...(roundQuestions['ffa'] || [])] }
    const n = totalRounds ? Math.max(totalRounds, 1) : roundsForTopCut(topCut || 8)
    for (let r = 1; r <= n; r++) init[r] = [...(roundQuestions[String(r)] || [])]
    return init
  // Why (logic): the snapshot is what the host opened the panel with — "رجوع للمحفوظ" returns to it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [history, setHistory] = useState([])
  const assignments = state.assignments || initial

  const [selected, setSelected] = useState(() => new Set())
  const lastClickRef = useRef(null)
  const [search, setSearch]   = useState('')
  const [rangeFrom, setRangeFrom] = useState('')
  const [rangeTo,   setRangeTo]   = useState('')
  const [note, setNote]       = useState(null)
  const [autoFfa,   setAutoFfa]   = useState('20')
  const [autoRound, setAutoRound] = useState('10')
  const [autoShuffle, setAutoShuffle] = useState(false)
  // Which number the host pins; the other side absorbs the rest so nothing is left out.
  const [autoFixed, setAutoFixed] = useState('ffa')
  const [expanded, setExpanded] = useState(() => new Set())

  const isSlotLocked = useCallback((slot) =>
    slot === 'ffa' ? ffaLocked : lockedRounds.some(r => Number(r) === Number(slot)),
  [ffaLocked, lockedRounds])

  // ── history ─────────────────────────────────────────────────────────────
  const commit = useCallback((nextAssignments, nextCap) => {
    setHistory(h => [...h.slice(-(HISTORY_LIMIT - 1)), { assignments, cap }])
    setState({ assignments: nextAssignments, cap: nextCap ?? cap })
  }, [assignments, cap])

  const undo = useCallback(() => {
    if (!history.length) return
    setState(history[history.length - 1])
    setHistory(history.slice(0, -1))
    setSelected(new Set())
    setNote({ bad: false, text: 'تم التراجع عن آخر خطوة' })
  }, [history])

  const resetToSaved = () => {
    commit(initial, topCut || 8)
    setSelected(new Set())
    setNote({ bad: false, text: 'رجعت للتخصيص المحفوظ — تقدر تتراجع عن ده كمان' })
  }

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z'
          && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        e.preventDefault(); undo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo])

  // ── derived ─────────────────────────────────────────────────────────────
  const slotOf = useMemo(() => {
    const m = new Map()
    for (const s of slots) for (const i of (assignments[s] || [])) m.set(i, s)
    return m
  }, [assignments, slots])

  const assignedCount = assignedIndices(assignments, roundCount).size
  const poolCount = deckQs.length - assignedCount

  const q = search.trim().toLowerCase()
  const matches = useMemo(() => {
    if (!q) return null
    const set = new Set()
    deckQs.forEach((d, i) => {
      const hay = `${i + 1} ${d?.question || ''} ${d?.question_ar || ''}`.toLowerCase()
      if (hay.includes(q)) set.add(i)
    })
    return set
  }, [q, deckQs])

  const draft = (() => {
    const out = { ffa: assignments['ffa'] || [] }
    for (let r = 1; r <= roundCount; r++) out[String(r)] = assignments[r] || []
    return out
  })()
  const check = validateRoundAssignments(draft, roundCount)

  const autoOptions = () => {
    const ffaCount = parseInt(autoFfa, 10), perRound = parseInt(autoRound, 10)
    if (autoFixed === 'ffa' && !ffaLocked && !(ffaCount >= 1)) return null
    if (autoFixed === 'round' && !(perRound >= 1)) return null
    return { fixed: ffaLocked ? 'ffa' : autoFixed, ffaCount, perRound }
  }

  const autoPreview = useMemo(() => {
    const opts = autoOptions()
    if (!opts) return null
    // Preview in deck order; shuffle only changes which questions, not the counts.
    return { next: autoDistribute(assignments, roundCount, deckQs.length, opts, isSlotLocked) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFfa, autoRound, autoFixed, assignments, roundCount, deckQs.length, isSlotLocked])

  // ── actions ─────────────────────────────────────────────────────────────
  const changeCap = (nextCap) => {
    if (!editableTopCut || !nextCap || nextCap === cap) return
    const prevRounds = roundsForTopCut(cap)
    commit(reshapeAssignments(assignments, prevRounds, roundsForTopCut(nextCap)), nextCap)
  }

  const applyAuto = () => {
    const opts = autoOptions()
    if (!opts) return setNote({ bad: true, text: 'اكتب العدد اللي عايز تثبّته' })
    const next = autoDistribute(assignments, roundCount, deckQs.length,
      { ...opts, shuffle: autoShuffle }, isSlotLocked)
    commit(next)
    setSelected(new Set())
    setNote({ bad: false, text: 'اتوزّعت — لو مش عاجبك اضغط «تراجع»' })
  }

  const moveSelected = (toSlot) => {
    if (!selected.size) return
    const { next, moved, skipped } = moveIndices(assignments, roundCount, [...selected], toSlot, isSlotLocked)
    if (!moved) return setNote({ bad: true, text: skipped ? 'الأسئلة دي في جولة منتهية' : 'مفيش حاجة اتغيرت' })
    commit(next)
    setSelected(new Set())
    const where = toSlot === 'pool' ? 'البنك' : toSlot === 'ffa' ? 'التصفيات' : getRoundName(Number(toSlot), roundCount)
    setNote({ bad: false, text: `اتنقل ${moved} سؤال إلى ${where}` + (skipped ? ` — ${skipped} في جولة منتهية اتسابوا` : '') })
  }

  const clearSlot = (slot) => {
    if (isSlotLocked(slot) || !(assignments[slot] || []).length) return
    const { next, moved } = moveIndices(assignments, roundCount, assignments[slot], 'pool', isSlotLocked)
    commit(next)
    setNote({ bad: false, text: `رجع ${moved} سؤال للبنك` })
  }

  const selectable = (i) => !isSlotLocked(slotOf.get(i) ?? 'pool-x')

  const clickCell = (i, e) => {
    if (!selectable(i)) return
    setNote(null)
    setSelected(prev => {
      const next = new Set(prev)
      if (e.shiftKey && lastClickRef.current !== null) {
        const [a, b] = [lastClickRef.current, i].sort((x, y) => x - y)
        for (let k = a; k <= b; k++) if (selectable(k)) next.add(k)
      } else if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })
    lastClickRef.current = i
  }

  const selectRange = () => {
    const from = parseInt(rangeFrom, 10), to = parseInt(rangeTo, 10)
    if (!Number.isFinite(from) || !Number.isFinite(to)) return setNote({ bad: true, text: 'اكتب رقم البداية والنهاية' })
    const lo = Math.max(1, Math.min(from, to)), hi = Math.min(deckQs.length, Math.max(from, to))
    if (hi < lo) return setNote({ bad: true, text: 'النطاق خارج حدود البنك' })
    const next = new Set(selected)
    let n = 0
    for (let k = lo - 1; k <= hi - 1; k++) if (selectable(k)) { next.add(k); n++ }
    setSelected(next)
    setNote({ bad: false, text: `اتحدد ${n} سؤال — اختار هتنقلهم فين من الشريط تحت` })
  }

  const selectWhere = (pred, label) => {
    const next = new Set()
    for (let i = 0; i < deckQs.length; i++) if (pred(i) && selectable(i)) next.add(i)
    setSelected(next)
    setNote({ bad: false, text: `اتحدد ${next.size} سؤال ${label}` })
  }

  // Why (product, Sohail 2026-11-14): no question may be left out of the deck.
  // Saving is blocked while the bank holds questions an open slot could take.
  const canAbsorb = !ffaLocked || rounds.some(r => !isSlotLocked(r))
  const leftBlocked = poolCount > 0 && canAbsorb

  const placeLeftovers = () => {
    commit(spreadLeftovers(assignments, roundCount, deckQs.length, isSlotLocked))
    setNote({ bad: false, text: `اتوزّع ${poolCount} سؤال على الجولات المفتوحة` })
  }

  const handleSave = () => {
    if (leftBlocked) return setNote({ bad: true, text: `فاضل ${poolCount} سؤال في البنك — اضغط «وزّع الباقي» الأول` })
    onSave(draft, editableTopCut ? cap : null)
  }

  // ── render helpers ──────────────────────────────────────────────────────
  const slotLabel = (s) => s === 'ffa' ? 'التصفيات (FFA)' : getRoundName(s, roundCount)

  const renderSlot = (slot) => {
    const locked = isSlotLocked(slot)
    const qs     = assignments[slot] || []
    const color  = slotColor(slot)
    const need   = slot === 'ffa' ? 1 : QUESTIONS_PER_MATCH
    const short  = !locked && qs.length < need
    const open   = expanded.has(slot)
    const canDrop = selected.size > 0 && !locked

    return (
      <div key={String(slot)} style={{
        borderTop: `1px solid ${canDrop ? color : 'var(--rule)'}`, borderBottom: `1px solid ${canDrop ? color : 'var(--rule)'}`,
        borderLeft: `1px solid ${canDrop ? color : 'var(--rule)'}`, borderRight: `4px solid ${color}`,
        borderRadius: 4, background: locked ? 'var(--paper-2)' : 'var(--paper)',
        opacity: locked ? 0.65 : 1, padding: '10px 12px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {locked && <Lock size={11} style={{ color: 'var(--ink-4)' }} />}
          <span className="ar" style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink)' }}>{slotLabel(slot)}</span>
          <span style={{
            fontFamily: 'var(--mono)', fontSize: 12, padding: '1px 8px', borderRadius: 10,
            background: `color-mix(in srgb, ${short ? 'var(--alert)' : color} 14%, var(--paper))`,
            color: short ? 'var(--alert)' : 'var(--ink)',
          }}>
            {qs.length}{short ? ` / ${need}` : ''}
          </span>
          {locked && <span className="ar" style={{ fontSize: 11, color: 'var(--ink-4)' }}>منتهية</span>}
          <div style={{ marginRight: 'auto', display: 'flex', gap: 6 }}>
            {canDrop && (
              <button onClick={() => moveSelected(slot)} style={solidBtn(color)} className="ar">
                ← انقل {selected.size} هنا
              </button>
            )}
            {!locked && qs.length > 0 && (
              <>
                <button onClick={() => selectWhere(i => slotOf.get(i) === slot, `من ${slotLabel(slot)}`)} style={ghostBtn} title="حدد أسئلة الجولة دي">
                  <MousePointerClick size={12} /> حدد
                </button>
                <button onClick={() => clearSlot(slot)} style={ghostBtn} title="رجّع أسئلتها للبنك">
                  <Eraser size={12} /> فضّي
                </button>
              </>
            )}
            {qs.length > 0 && (
              <button onClick={() => setExpanded(p => { const n = new Set(p); if (n.has(slot)) n.delete(slot); else n.add(slot); return n })} style={ghostBtn}>
                {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
            )}
          </div>
        </div>

        <p style={{ fontFamily: 'var(--mono)', fontSize: 12, color: qs.length ? 'var(--ink-2)' : 'var(--ink-4)', margin: '6px 0 0', direction: 'rtl' }} className="ar">
          {qs.length ? `أسئلة: ${formatRanges(qs)}` : 'فاضية — حدد أسئلة من الخريطة وانقلها هنا'}
        </p>

        {open && (
          <div style={{ marginTop: 8, maxHeight: 220, overflowY: 'auto', borderTop: '1px solid var(--rule)' }}>
            {qs.map(i => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', borderBottom: '1px dashed var(--rule)' }}>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: color, minWidth: 34 }}>#{i + 1}</span>
                <span dir="auto" style={{ flex: 1, fontSize: 12, color: 'var(--ink-2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {deckQs[i]?.question || '—'}
                </span>
                {!locked && (
                  <button onClick={() => commit(moveIndices(assignments, roundCount, [i], 'pool', isSlotLocked).next)}
                    title="رجّعه للبنك"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-4)', fontSize: 16, lineHeight: 1 }}>×</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // ── layout ──────────────────────────────────────────────────────────────
  return (
    <div className="paper-grain" style={{
      position: 'fixed', inset: 0, zIndex: 50, background: 'var(--paper)', color: 'var(--ink)',
      display: 'flex', flexDirection: 'column',
    }} dir="rtl">

      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
        padding: '12px 16px', borderBottom: '2px solid var(--ink)', flexShrink: 0,
      }}>
        <h2 className="ar" style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 19, margin: 0 }}>
          تخصيص أسئلة الجولات
        </h2>
        <span className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>
          {deckQs.length} سؤال · متخصص {assignedCount} · في البنك {poolCount}
        </span>

        <div style={{ marginRight: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {editableTopCut && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, border: '1px solid var(--rule)', padding: '4px 10px', borderRadius: 4 }}>
              <span className="ar" style={{ color: 'var(--ink-3)', fontSize: 11 }}>المتأهلين</span>
              <button onClick={() => changeCap(cap / 2)} disabled={cap <= TOP_CUT_CHOICES[0]}
                style={{ ...ghostBtn, padding: 4, opacity: cap <= TOP_CUT_CHOICES[0] ? 0.4 : 1 }}><Minus size={10} /></button>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 14, fontWeight: 600, minWidth: 26, textAlign: 'center' }}>{cap}</span>
              <button onClick={() => changeCap(cap * 2)} disabled={cap >= TOP_CUT_CHOICES[TOP_CUT_CHOICES.length - 1]}
                style={{ ...ghostBtn, padding: 4, opacity: cap >= TOP_CUT_CHOICES[TOP_CUT_CHOICES.length - 1] ? 0.4 : 1 }}><Plus size={10} /></button>
              <span className="ar" style={{ color: 'var(--ink-4)', fontSize: 11 }}>= {roundCount} {roundCount === 1 ? 'جولة' : 'جولات'}</span>
            </div>
          )}
          <button onClick={undo} disabled={!history.length} title="تراجع (Ctrl+Z)"
            style={{ ...ghostBtn, opacity: history.length ? 1 : 0.4, cursor: history.length ? 'pointer' : 'default' }}>
            <Undo2 size={13} /> تراجع{history.length ? ` (${history.length})` : ''}
          </button>
          <button onClick={resetToSaved} style={ghostBtn} title="ارجع للي كان محفوظ لما فتحت الصفحة">
            <RotateCcw size={13} /> المحفوظ
          </button>
          <button onClick={onClose} style={{ ...ghostBtn, padding: 7 }} aria-label="إغلاق"><X size={15} /></button>
        </div>
      </div>

      {/* Auto-distribute */}
      <div style={{
        display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8,
        padding: '10px 16px', borderBottom: '1px solid var(--rule)', background: 'var(--paper-2)', flexShrink: 0,
      }}>
        <Wand2 size={14} style={{ color: 'var(--navy)' }} />
        <span className="ar" style={{ fontSize: 13, fontWeight: 600 }}>توزيع تلقائي</span>
        {ffaLocked ? (
          <span className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>
            كل أسئلة البنك هتتقسم بالتساوي على الجولات المفتوحة
          </span>
        ) : <>
          <span className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>ثبّت:</span>
          {[['ffa', 'التصفيات', autoFfa, setAutoFfa], ['round', 'كل جولة', autoRound, setAutoRound]].map(([key, label, val, setVal]) => {
            const on = autoFixed === key
            return (
              <label key={key} className="ar" style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 8px', borderRadius: 3, cursor: 'pointer',
                border: `1px solid ${on ? 'var(--navy)' : 'var(--rule)'}`,
                background: on ? 'color-mix(in srgb, var(--navy) 8%, var(--paper))' : 'transparent',
              }}>
                <input type="radio" name="autoFixed" checked={on} onChange={() => setAutoFixed(key)} />
                <span style={{ fontSize: 12 }}>{label}</span>
                {on
                  ? <input type="number" min={1} value={val} aria-label={label}
                      onChange={e => setVal(e.target.value)} style={inputStyle} />
                  : <span style={{ fontSize: 11, color: 'var(--ink-4)' }}>الباقي</span>}
              </label>
            )
          })}
        </>}
        <label className="ar" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--ink-2)', cursor: 'pointer' }}>
          <input type="checkbox" checked={autoShuffle} onChange={e => setAutoShuffle(e.target.checked)} />
          <Shuffle size={12} /> عشوائي
        </label>
        <button onClick={applyAuto} style={solidBtn('var(--navy)')} className="ar">وزّع</button>
        {autoPreview && (
          <span className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>
            هيبقى:{' '}
            {slots.filter(s => !isSlotLocked(s)).map(s => `${s === 'ffa' ? 'التصفيات' : getRoundName(s, roundCount)} ${autoPreview.next[s].length}`).join(' · ')}
          </span>
        )}
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>

          {/* Bank map */}
          <section style={{ flex: '1 1 420px', minWidth: 0, border: '1px solid var(--rule)', borderRadius: 4, padding: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="ar" style={{ fontWeight: 600, fontSize: 13 }}>خريطة البنك</span>
              <div style={{ position: 'relative', flex: '1 1 160px' }}>
                <Search size={12} style={{ position: 'absolute', right: 8, top: 9, color: 'var(--ink-4)' }} />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="دوّر بكلمة أو رقم"
                  style={{ ...inputStyle, width: '100%', textAlign: 'right', padding: '6px 26px 6px 8px', fontFamily: 'var(--arabic)' }} />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>حدد من</span>
              <input type="number" min={1} max={deckQs.length} value={rangeFrom} onChange={e => setRangeFrom(e.target.value)} placeholder="1" style={inputStyle} />
              <span className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>إلى</span>
              <input type="number" min={1} max={deckQs.length} value={rangeTo} onChange={e => setRangeTo(e.target.value)}
                placeholder={String(deckQs.length)} style={inputStyle}
                onKeyDown={e => e.key === 'Enter' && selectRange()} />
              <button onClick={selectRange} style={ghostBtn} className="ar">حدد</button>
              <span style={{ width: 1, height: 20, background: 'var(--rule)' }} />
              <button onClick={() => selectWhere(i => !slotOf.has(i), 'من البنك')} style={ghostBtn} className="ar">الباقي في البنك</button>
              {matches && <button onClick={() => selectWhere(i => matches.has(i), 'من نتيجة البحث')} style={ghostBtn} className="ar">نتيجة البحث ({matches.size})</button>}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <Legend color="var(--rule)" label={`البنك ${poolCount}`} />
              {slots.map(s => <Legend key={s} color={slotColor(s)} label={`${s === 'ffa' ? 'التصفيات' : getRoundName(s, roundCount)} ${(assignments[s] || []).length}`} />)}
            </div>

            <p className="ar" style={{ fontSize: 11, color: 'var(--ink-4)', margin: '0 0 8px' }}>
              اضغط رقم لتحديده، وShift + ضغطة تحدد كل اللي بينهم. الرقم المقفول في جولة منتهية مينفعش يتحدد.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(38px, 1fr))', gap: 4, direction: 'ltr' }}>
              {deckQs.map((d, i) => {
                const s = slotOf.get(i)
                const c = s !== undefined ? slotColor(s) : null
                const sel = selected.has(i)
                const can = selectable(i)
                const dim = matches && !matches.has(i)
                return (
                  <button key={i} onClick={e => clickCell(i, e)} title={`#${i + 1} — ${d?.question || ''}`}
                    style={{
                      height: 28, borderRadius: 3, fontFamily: 'var(--mono)', fontSize: 11,
                      border: sel ? '2px solid var(--ink)' : `1px solid ${c || 'var(--rule)'}`,
                      background: c ? `color-mix(in srgb, ${c} ${sel ? 45 : 22}%, var(--paper))` : sel ? 'var(--paper-3)' : 'var(--paper)',
                      color: 'var(--ink)', cursor: can ? 'pointer' : 'not-allowed',
                      opacity: dim ? 0.2 : can ? 1 : 0.5, fontWeight: sel ? 700 : 400, padding: 0,
                    }}>
                    {i + 1}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Slots */}
          <section style={{ flex: '1 1 340px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {renderSlot('ffa')}
            <div className="ar" style={{ fontSize: 11, color: 'var(--ink-4)', textAlign: 'center' }}>— جولات الـ Bracket (كل ماتش في الجولة بيلعب أسئلتها كلها) —</div>
            {rounds.map(r => renderSlot(r))}
          </section>
        </div>
      </div>

      {/* Selection bar */}
      {selected.size > 0 && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '10px 16px',
          borderTop: '2px solid var(--ink)', background: 'color-mix(in srgb, var(--navy) 7%, var(--paper))', flexShrink: 0,
        }}>
          <span className="ar" style={{ fontWeight: 600, fontSize: 13 }}>محدد {selected.size}</span>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {formatRanges([...selected])}
          </span>
          <span className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>انقل إلى:</span>
          {slots.filter(s => !isSlotLocked(s)).map(s => (
            <button key={s} onClick={() => moveSelected(s)} style={solidBtn(slotColor(s))} className="ar">
              {s === 'ffa' ? 'التصفيات' : getRoundName(s, roundCount)}
            </button>
          ))}
          <button onClick={() => moveSelected('pool')} style={ghostBtn} className="ar">البنك</button>
          <button onClick={() => setSelected(new Set())} style={{ ...ghostBtn, marginRight: 'auto' }} className="ar">إلغاء التحديد</button>
        </div>
      )}

      {/* Footer */}
      <div style={{ borderTop: '1px solid var(--rule)', flexShrink: 0 }}>
        {(note || !check.ok || leftBlocked) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '8px 16px', borderBottom: '1px solid var(--rule)' }}>
            {note && (
              <p className="ar" style={{ fontSize: 12, margin: 0, color: note.bad ? 'var(--alert)' : 'var(--success)' }}>{note.text}</p>
            )}
            {leftBlocked && (
              <p className="ar" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--alert)', margin: 0, flexWrap: 'wrap' }}>
                <AlertTriangle size={13} style={{ flexShrink: 0 }} />
                فاضل {poolCount} سؤال في البنك ({formatRanges(deckQs.map((_, i) => i).filter(i => !slotOf.has(i)))}) — مفيش سؤال يتساب.
                <button onClick={placeLeftovers} style={solidBtn('var(--alert)')} className="ar">وزّع الباقي على الجولات</button>
              </p>
            )}
            {!check.ok && (
              <p className="ar" style={{ display: 'flex', gap: 6, fontSize: 12, color: 'var(--alert)', margin: 0 }}>
                <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                التخصيص إجباري — ناقص: {check.missing.map(m => `${m.label} (${m.have}/${m.need})`).join('، ')}
              </p>
            )}
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, padding: '12px 16px' }}>
          <button onClick={onClose} className="ar" style={{
            flex: 1, padding: '11px 0', background: 'var(--paper-2)', border: '1px solid var(--rule)',
            borderRadius: 4, cursor: 'pointer', fontFamily: 'var(--sans)', fontSize: 14, color: 'var(--ink-2)',
          }}>
            إغلاق
          </button>
          <button onClick={handleSave} className="ar" style={{
            flex: 3, padding: '11px 0', borderRadius: 4, cursor: 'pointer', fontFamily: 'var(--sans)', fontWeight: 500, fontSize: 14,
            background: check.ok && !leftBlocked ? 'var(--ink)' : 'var(--paper-2)',
            border: `1px solid ${check.ok && !leftBlocked ? 'var(--ink)' : 'var(--rule)'}`,
            color: check.ok && !leftBlocked ? 'var(--paper)' : 'var(--ink-3)',
          }}>
            {leftBlocked ? `وزّع الـ ${poolCount} الباقيين الأول` : check.ok ? 'حفظ التخصيص' : 'حفظ (ناقص أسئلة)'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Legend({ color, label }) {
  return (
    <span className="ar" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--ink-2)' }}>
      <span style={{ width: 10, height: 10, borderRadius: 2, background: `color-mix(in srgb, ${color} 40%, var(--paper))`, border: `1px solid ${color}` }} />
      {label}
    </span>
  )
}
