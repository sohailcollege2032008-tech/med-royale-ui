import { useRef } from 'react'
import MathText from '../common/MathText'
import { getDir } from '../../utils/rtlUtils'

const KEYS = ['A', 'B', 'C', 'D', 'E', 'F']

/**
 * AnswerSheet — the MCQ answer rows for the live game and the reveal state.
 *
 * One row per choice (never a 2x2 grid) so long clinical stems stay scannable,
 * a fixed 44px key badge, and a reserved status slot so the reveal never
 * reflows the sheet. States are expressed with data-state so light and dark
 * themes both come from the design tokens in src/styles/globals.css.
 */
export default function AnswerSheet({
  choices = [],
  forceRtl = false,
  mode = 'select', // 'select' | 'locked' | 'reveal'
  selectedIndex = null,
  correctIndex = null,
  onSelect,
  label = 'الاختيارات',
}) {
  const rowRefs = useRef([])
  const interactive = mode === 'select'

  const moveFocus = (from, delta) => {
    const next = (from + delta + choices.length) % choices.length
    rowRefs.current[next]?.focus()
  }

  const handleKeyDown = (event, index) => {
    if (!interactive) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault()
      moveFocus(index, 1)
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault()
      moveFocus(index, -1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect?.(index)
    } else if (/^[1-9]$/.test(event.key)) {
      const target = Number(event.key) - 1
      if (target < choices.length) {
        event.preventDefault()
        onSelect?.(target)
      }
    } else if (/^[a-fA-F]$/.test(event.key)) {
      const target = event.key.toUpperCase().charCodeAt(0) - 65
      if (target < choices.length) {
        event.preventDefault()
        onSelect?.(target)
      }
    }
  }

  const stateFor = (choice, index) => {
    if (mode === 'reveal') {
      if (index === correctIndex) return 'correct'
      if (index === selectedIndex) return 'wrong'
      return 'muted'
    }
    if (mode === 'locked' && index === selectedIndex) return 'selected'
    if (mode === 'locked') return 'muted'
    if (index === selectedIndex) return 'selected'
    return 'idle'
  }

  return (
    <div className="mr-answers" role="radiogroup" aria-label={label} dir={getDir(choices.join(' '), forceRtl)}>
      {choices.map((choice, index) => {
        const state = stateFor(choice, index)
        const isInteractive = interactive
        return (
          <button
            key={index}
            ref={el => { rowRefs.current[index] = el }}
            type="button"
            role="radio"
            aria-checked={index === selectedIndex}
            aria-disabled={isInteractive ? undefined : 'true'}
            data-state={state}
            className="mr-answer"
            tabIndex={isInteractive ? (index === (selectedIndex ?? 0) ? 0 : -1) : -1}
            onClick={isInteractive ? () => onSelect?.(index) : undefined}
            onKeyDown={event => handleKeyDown(event, index)}
          >
            <span className="mr-answer__key" aria-hidden="true">{KEYS[index] ?? index + 1}</span>
            <span className="mr-answer__text">
              <MathText text={choice} dir={getDir(choice, forceRtl)} />
            </span>
            <span className="mr-answer__mark" aria-hidden="true">
              {state === 'correct' ? '✓' : state === 'wrong' ? '✗' : ''}
            </span>
          </button>
        )
      })}
    </div>
  )
}
