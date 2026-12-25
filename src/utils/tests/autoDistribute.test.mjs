import test from 'node:test'
import assert from 'node:assert/strict'
import { autoDistribute, moveIndices, formatRanges, spreadLeftovers, splitEven } from '../roundDistribution.js'

const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i)
const all = (o, n) => ['ffa', ...range(1, n + 1)].flatMap(k => o[k] || [])
const noneLeft = (o, n, deck) => {
  const a = all(o, n)
  assert.equal(a.length, deck, 'every question assigned once')
  assert.equal(new Set(a).size, deck, 'no duplicates')
}

test('fixed FFA, surplus: FFA exactly 20, rest split over rounds, extra to first round', () => {
  const out = autoDistribute({}, 3, 61, { fixed: 'ffa', ffaCount: 20 })   // 41 for 3 rounds
  assert.deepEqual(out.ffa, range(0, 20))
  assert.deepEqual([out[1], out[2], out[3]].map(a => a.length), [14, 14, 13])
  noneLeft(out, 3, 61)
})

test('fixed FFA, shortage: 27 for 4 rounds → 7/7/7/6', () => {
  const out = autoDistribute({}, 4, 47, { fixed: 'ffa', ffaCount: 20 })
  assert.deepEqual([1, 2, 3, 4].map(r => out[r].length), [7, 7, 7, 6])
  noneLeft(out, 4, 47)
})

test('fixed per-round: every round exactly 10, FFA takes all the rest', () => {
  const out = autoDistribute({}, 3, 87, { fixed: 'round', perRound: 10 })
  assert.deepEqual([out.ffa.length, out[1].length, out[2].length, out[3].length], [57, 10, 10, 10])
  noneLeft(out, 3, 87)
})

test('fixed per-round but bank too small: FFA keeps 1, rounds share the rest', () => {
  const out = autoDistribute({}, 3, 20, { fixed: 'round', perRound: 10 })
  assert.equal(out.ffa.length, 1)
  assert.deepEqual([1, 2, 3].map(r => out[r].length), [7, 6, 6])
  noneLeft(out, 3, 20)
})

test('running tournament: locked FFA + round 1 untouched, open rounds take everything else', () => {
  const prev = { ffa: [0, 1, 2], 1: [3, 4, 5, 6, 7], 2: [40], 3: [] }
  const locked = s => s === 'ffa' || Number(s) === 1
  const out = autoDistribute(prev, 3, 45, { fixed: 'ffa', ffaCount: 20 }, locked)
  assert.deepEqual(out.ffa, [0, 1, 2])
  assert.deepEqual(out[1], [3, 4, 5, 6, 7])
  assert.deepEqual(out[2], range(8, 27))
  assert.deepEqual(out[3], range(27, 45))
  noneLeft(out, 3, 45)
})

test('all slots locked: nothing changes', () => {
  const prev = { ffa: [0], 1: [1, 2, 3, 4, 5] }
  assert.deepEqual(autoDistribute(prev, 1, 30, { ffaCount: 20 }, () => true), prev)
})

test('shuffle keeps the counts and still leaves nothing out', () => {
  let seed = 7
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const out = autoDistribute({}, 2, 40, { fixed: 'ffa', ffaCount: 20, shuffle: true, rng })
  assert.deepEqual([out.ffa.length, out[1].length, out[2].length], [20, 10, 10])
  assert.notDeepEqual(out.ffa, range(0, 20))
  noneLeft(out, 2, 40)
})

test('spreadLeftovers puts the bank into open rounds, first round gets the odd one', () => {
  const prev = { ffa: range(0, 10), 1: [10, 11], 2: [12], 3: [] }
  const out = spreadLeftovers(prev, 3, 20, s => s === 'ffa')
  assert.deepEqual(out[1], [10, 11, 13, 14, 15])
  assert.deepEqual(out[2], [12, 16, 17])
  assert.deepEqual(out[3], [18, 19])
  noneLeft(out, 3, 20)
})

test('spreadLeftovers falls back to the FFA when every round is locked', () => {
  const out = spreadLeftovers({ ffa: [0], 1: [1] }, 1, 4, s => s !== 'ffa')
  assert.deepEqual(out.ffa, [0, 2, 3])
})

test('splitEven', () => {
  assert.deepEqual(splitEven([1, 2, 3, 4, 5], 2), [[1, 2, 3], [4, 5]])
})

test('moveIndices moves from any unlocked slot and skips locked ones', () => {
  const prev = { ffa: [0, 1], 1: [2, 3], 2: [4] }
  const { next, moved, skipped } = moveIndices(prev, 2, [1, 3, 9], 2, s => s === 'ffa')
  assert.deepEqual(next.ffa, [0, 1])
  assert.deepEqual(next[1], [2])
  assert.deepEqual(next[2], [3, 4, 9])
  assert.equal(moved, 2)
  assert.equal(skipped, 1)
})

test('moveIndices refuses a locked destination and pool unassigns', () => {
  const prev = { ffa: [0], 1: [1, 2] }
  assert.equal(moveIndices(prev, 1, [2], 'ffa', s => s === 'ffa').moved, 0)
  assert.deepEqual(moveIndices(prev, 1, [2], 'pool').next[1], [1])
})

test('formatRanges compresses runs', () => {
  assert.equal(formatRanges([0, 1, 2, 4, 9, 10]), '1–3، 5، 10–11')
  assert.equal(formatRanges([]), '')
})
