// Pure, no imports, so node --test can load it directly.
// Slot keys: 'ffa' and bracket rounds 1..roundCount (numbers or numeric strings).

const asc = (a, b) => a - b

function cloneSlots(assignments, roundCount) {
  const src = assignments || {}
  const out = { ffa: [...(src.ffa || [])] }
  for (let r = 1; r <= roundCount; r++) out[r] = [...(src[r] || [])]
  return out
}

/** Split `items` into `k` contiguous chunks, sizes differing by ≤1, bigger ones first. */
export function splitEven(items, k) {
  const out = []
  let at = 0
  for (let c = 0; c < k; c++) {
    const size = Math.floor(items.length / k) + (c < items.length % k ? 1 : 0)
    out.push(items.slice(at, at + size))
    at += size
  }
  return out
}

/**
 * Fill the unlocked slots with EVERY question not held by a locked slot.
 * Why (product, Sohail 2026-11-14): no question in the deck is ever left out.
 * The host fixes ONE number and the other side absorbs the rest:
 *   fixed 'ffa'   → FFA takes exactly `ffaCount`; the rest is split evenly over
 *                   the unlocked rounds, odd ones to the earliest rounds.
 *   fixed 'round' → each unlocked round takes exactly `perRound`; the FFA takes
 *                   everything else (at least 1 — if that's impossible the
 *                   rounds share what's left after the FFA's 1 question).
 * If the FFA is locked (already played), the rounds always share everything.
 * Locked slots keep their questions and those indices are never reused.
 */
export function autoDistribute(
  assignments, roundCount, deckLength,
  { fixed = 'ffa', ffaCount = 0, perRound = 0, shuffle = false, rng = Math.random },
  isLocked = () => false,
) {
  const out = cloneSlots(assignments, roundCount)

  const taken = new Set()
  if (isLocked('ffa')) out.ffa.forEach(i => taken.add(i))
  for (let r = 1; r <= roundCount; r++) if (isLocked(r)) out[r].forEach(i => taken.add(i))

  const free = []
  for (let i = 0; i < deckLength; i++) if (!taken.has(i)) free.push(i)
  if (shuffle) {
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [free[i], free[j]] = [free[j], free[i]]
    }
  }

  const rounds = []
  for (let r = 1; r <= roundCount; r++) if (!isLocked(r)) rounds.push(r)
  const ffaOpen = !isLocked('ffa')

  if (!rounds.length) {               // nothing else can receive questions
    if (ffaOpen) out.ffa = free.sort(asc)
    return out
  }
  if (!ffaOpen) {
    splitEven(free, rounds.length).forEach((chunk, k) => { out[rounds[k]] = chunk.sort(asc) })
    return out
  }

  let ffaTake
  if (fixed === 'round') {
    const per = Math.max(0, perRound | 0)
    ffaTake = Math.max(Math.min(1, free.length), free.length - per * rounds.length)
  } else {
    ffaTake = Math.min(free.length, Math.max(0, ffaCount | 0))
  }
  out.ffa = free.splice(0, ffaTake).sort(asc)
  splitEven(free, rounds.length).forEach((chunk, k) => { out[rounds[k]] = chunk.sort(asc) })
  return out
}

/**
 * Put every question still in the bank into the unlocked rounds — contiguous,
 * evenly, extra ones to the earliest rounds. Falls back to the FFA when no round
 * is open. Existing assignments are not touched.
 */
export function spreadLeftovers(assignments, roundCount, deckLength, isLocked = () => false) {
  const out = cloneSlots(assignments, roundCount)
  const used = new Set([...out.ffa, ...Array.from({ length: roundCount }, (_, i) => out[i + 1]).flat()])
  const left = []
  for (let i = 0; i < deckLength; i++) if (!used.has(i)) left.push(i)
  if (!left.length) return out
  const rounds = []
  for (let r = 1; r <= roundCount; r++) if (!isLocked(r)) rounds.push(r)
  if (rounds.length) {
    splitEven(left, rounds.length).forEach((chunk, k) => {
      out[rounds[k]] = [...out[rounds[k]], ...chunk].sort(asc)
    })
  } else if (!isLocked('ffa')) {
    out.ffa = [...out.ffa, ...left].sort(asc)
  }
  return out
}

/**
 * Move questions to a slot ('pool' = unassign). Questions sitting in a locked
 * slot are skipped, and nothing can be moved INTO a locked slot.
 * @returns {{ next: object, moved: number, skipped: number }}
 */
export function moveIndices(assignments, roundCount, indices, toSlot, isLocked = () => false) {
  const next = cloneSlots(assignments, roundCount)
  if (toSlot !== 'pool' && isLocked(toSlot)) return { next, moved: 0, skipped: indices.length }

  const where = new Map()
  for (const key of ['ffa', ...Array.from({ length: roundCount }, (_, i) => i + 1)]) {
    for (const i of next[key]) where.set(i, key)
  }

  const movable = []
  let skipped = 0
  for (const i of indices) {
    const from = where.get(i)
    if (from !== undefined && isLocked(from)) { skipped++; continue }
    if (from !== undefined && String(from) === String(toSlot)) continue
    movable.push(i)
  }
  const set = new Set(movable)
  for (const key of Object.keys(next)) {
    if (!isLocked(key === 'ffa' ? 'ffa' : Number(key))) next[key] = next[key].filter(i => !set.has(i))
  }
  if (toSlot !== 'pool') {
    const key = toSlot === 'ffa' ? 'ffa' : Number(toSlot)
    next[key] = [...next[key], ...movable].sort(asc)
  }
  return { next, moved: movable.length, skipped }
}

/** 0-based indices → "1–20، 35، 40–45" (1-based, for display). */
export function formatRanges(indices) {
  const s = [...new Set(indices)].sort(asc)
  const parts = []
  for (let k = 0; k < s.length; k++) {
    let j = k
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++
    parts.push(j > k ? `${s[k] + 1}–${s[j] + 1}` : `${s[k] + 1}`)
    k = j
  }
  return parts.join('، ')
}
