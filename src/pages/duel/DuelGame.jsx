import { duelService } from '../../services/gameService'
import { track } from '../../lib/analytics.js'



import { useGamePresence } from '../../hooks/useGamePresence'
import { useServerClock } from '../../hooks/useServerClock'
import { useEffect, useState, useRef, useCallback } from 'react'
import MathText from '../../components/common/MathText'
import { useParams, useNavigate } from 'react-router-dom'


import { useAuth } from '../../hooks/useAuth'
import { soundManager } from '../../utils/soundManager'
import useTitleAlert from '../../hooks/useTitleAlert'
import SoundToggle from '../../components/common/SoundToggle'
import LockLamp from '../../components/tournament/LockLamp'
import { WifiOff, LogOut, Flag } from 'lucide-react'

const QUESTION_DURATION_MS    = 30_000
const REVEAL_DURATION_MS      = 4_000
const FORFEIT_TIMEOUT_S       = 120
const MIN_QUESTION_DISPLAY_MS = 800   // min local display before triggering reveal (catch-up guard)
const MIN_REVEAL_DISPLAY_MS   = 1_500 // min local display before advancing to next question

// ── Editorial player pill ─────────────────────────────────────────────────────
/**
 * `locked` is the opponent's answer state while the question is open — filled
 * when their answer is in, pulsing while they are still choosing. It is the
 * single biggest source of pressure in a 1v1 and the player could not see it:
 * the spectators on the live bracket could, and the two people actually playing
 * could not. It says WHETHER they answered, never what they picked.
 * `note` is a line for after the reveal (who was faster).
 */
function PlayerPill({ player, score, align = 'right', locked = null, note = null }) {
  if (!player) return <div style={{ width: 100 }} />
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexDirection: align === 'left' ? 'row-reverse' : 'row' }}>
      <div style={{
        width: 34, height: 34, borderRadius: '50%',
        border: '2px solid var(--ink)',
        overflow: 'hidden', flexShrink: 0, background: 'var(--paper-3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {player.avatar_url
          ? <img src={player.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <span style={{ fontFamily: 'var(--serif)', fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}>
              {(player.nickname || '?')[0]}
            </span>
        }
      </div>
      <div style={{ minWidth: 0, textAlign: align === 'left' ? 'right' : 'left' }}>
        <p style={{ fontFamily: 'var(--serif)', fontSize: 12, fontWeight: 500, color: 'var(--ink)', margin: 0, maxWidth: 72, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {player.nickname}
        </p>
        <p style={{ fontFamily: 'var(--mono)', fontSize: 15, fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
          {score ?? 0}
        </p>
        {locked != null && (
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 2,
            flexDirection: align === 'left' ? 'row-reverse' : 'row',
          }}>
            <LockLamp locked={locked} size={5} />
            <span className="ar" style={{
              fontFamily: 'var(--sans)', fontSize: 9.5, fontWeight: 600, whiteSpace: 'nowrap',
              color: locked ? 'var(--success)' : 'var(--ink-4)',
            }}>
              {locked ? 'قفل إجابته' : 'لسه بيفكّر'}
            </span>
          </span>
        )}
        {note && (
          <p className="ar" style={{
            fontFamily: 'var(--sans)', fontSize: 9.5, color: 'var(--ink-3)',
            margin: '2px 0 0', whiteSpace: 'nowrap',
          }}>
            {note}
          </p>
        )}
      </div>
    </div>
  )
}

// One side of the pre-match story. Module scope, not a closure inside VsStory —
// a component created during render is remounted on every pass.
function StorySide({ side, align }) {
  return (
    <div style={{
      flex: 1, minWidth: 0, textAlign: align,
      display: 'flex', flexDirection: 'column', gap: 3,
      alignItems: align === 'right' ? 'flex-end' : 'flex-start',
    }}>
      {side?.seed ? (
        <span className="folio" style={{
          fontSize: 9, color: 'var(--gold)', border: '1px solid var(--gold)',
          padding: '1px 6px', letterSpacing: '0.12em',
        }}>
          SEED {side.seed}
        </span>
      ) : <span />}
      {side?.path && (
        <span className="ar" style={{
          fontFamily: 'var(--sans)', fontSize: 10.5, color: 'var(--ink-3)', lineHeight: 1.5,
        }}>
          {side.path}
        </span>
      )}
    </div>
  )
}

// ── Pre-match story (tournament duels) ───────────────────────────────────────
// Five seconds of dead countdown used to be all a player got before a knockout
// match. This is the same five seconds with the stakes in it: where each of you
// came from, and what the winner walks away with.
function VsStory({ intro, myUid, oppUid }) {
  if (!intro) return null
  const mine = intro.sides?.[myUid]
  const theirs = oppUid ? intro.sides?.[oppUid] : null
  if (!mine && !theirs && !intro.stake) return null

  return (
    <div style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Left column is MINE, to sit under my own pill — the VS row above is
          laid out left-to-right (me, VS, them), so mirroring this block would
          put each player's seed under the other one's name. */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <StorySide side={mine} align="left" />
        <span style={{ width: 1, alignSelf: 'stretch', background: 'var(--rule)' }} />
        <StorySide side={theirs} align="right" />
      </div>
      {intro.stake && (
        <div style={{
          textAlign: 'center', padding: '6px 10px',
          borderTop: '1px solid var(--rule)', borderBottom: '1px solid var(--rule)',
          background: 'color-mix(in srgb, var(--gold) 6%, transparent)',
        }}>
          <span className="ar" style={{
            fontFamily: 'var(--serif)', fontSize: 13, fontWeight: 500, color: 'var(--gold)',
          }}>
            {intro.stake}
          </span>
        </div>
      )}
    </div>
  )
}

// ── Timer bar (thin ink rule) ─────────────────────────────────────────────────
function TimerBar({ pct }) {
  const color = pct > 0.5 ? 'var(--ink)' : pct > 0.25 ? 'var(--gold)' : 'var(--alert)'
  return (
    <div style={{ height: 3, background: 'var(--rule)', width: '100%', flexShrink: 0 }}>
      <div style={{
        height: '100%', width: `${Math.max(0, pct * 100)}%`,
        background: color, transition: 'width 200ms linear, background 300ms',
      }} />
    </div>
  )
}

/**
 * DuelGame — standalone or tournament-embedded.
 * Props:
 *   duelPath          {string}  RTDB base path — default 'duels'
 *   questionDurationMs {number} override for question timer
 *   onFinished        {fn}      called on game end
 *   duelIdOverride    {string}  use this instead of URL param
 *   isObserver        {bool}    host watching; disables answers
 *   tournamentBadge   {string}  e.g. "بطولة X — النهائي"
 */
export default function DuelGame({
  duelPath          = 'duels',
  questionDurationMs: propDurationMs,
  onFinished,
  duelIdOverride,
  isObserver        = false,
  tournamentBadge   = null,
  vsIntro           = null,
} = {}) {
  const { duelId: duelIdParam } = useParams()
  const duelId  = duelIdOverride || duelIdParam
  const navigate = useNavigate()
  const { session } = useAuth()
  const uid = session?.uid

  const activeDurationMs = propDurationMs || QUESTION_DURATION_MS

  const [duel, setDuel]               = useState(null)
  const [loading, setLoading]         = useState(true)
  const [loadError, setLoadError]     = useState(null)
  const [timerPct, setTimerPct]       = useState(1)
  const [selectedChoice, setSelectedChoice] = useState(null)
  const [hasAnswered, setHasAnswered] = useState(false)

  const [, setWatchOpponentUid]   = useState(null)
  const [opponentConnected, setOpponentConnected] = useState(true)
  const [disconnectCountdown, setDisconnectCountdown] = useState(null)

  const [confirmAction, setConfirmAction] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const [startCountdown,  setStartCountdown]  = useState(null)

  const duelRef             = useRef(null)
  const serverOffsetRef     = useServerClock()
  const revealInProgressRef = useRef(false)
  const nextInProgressRef   = useRef(false)
  const hasAnsweredRef      = useRef(false)
  const timerIntervalRef    = useRef(null)


  const questionLocalStartRef = useRef(0)
  const revealLocalStartRef   = useRef(0)

  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- serverOffsetRef is a stable ref object; its .current is read lazily
  const serverNow = useCallback(() => Date.now() + serverOffsetRef.current, [])



  useEffect(() => { duelRef.current = duel }, [duel])

  // ── Sound Effect Triggers ──────────────────────────────────────────────────
  const soundPlayedQiRef = useRef(-1)
  const lastTickTimeRef = useRef(0)

  useEffect(() => {
    if (!duel || isObserver) return
    const qi = duel.current_question_index ?? 0
    if (duel.status === 'revealing' && soundPlayedQiRef.current !== qi) {
      soundPlayedQiRef.current = qi
      const myAns = duel.answers?.[qi]?.[uid]
      if (myAns?.is_correct) {
        soundManager.playCorrect()
      } else {
        soundManager.playWrong()
      }
    }
  }, [duel?.status, duel?.current_question_index, duel?.answers, uid, isObserver])

  // A backgrounded tab is where the match-start sound is most likely to be
  // blocked, and the question is already counting down by then. The tab strip
  // needs no permission and no gesture.
  useTitleAlert(
    !isObserver && (duel?.status === 'playing' || duel?.status === 'revealing'),
    '⚡ ماتشك شغال!',
  )

  // The opponent locked in. The lamp in their pill says so visually; this says
  // it while you are still reading choice C. Once per question (the ref), and
  // never while revealing — by then everyone has answered and the news is old.
  const oppLockCueRef = useRef(-1)
  useEffect(() => {
    if (isObserver || duel?.status !== 'playing') return
    const qi     = duel.current_question_index ?? 0
    const oppUid = Object.keys(duel.players || {}).find(u => u !== uid)
    if (!oppUid || !duel.answers?.[qi]?.[oppUid]) return
    if (oppLockCueRef.current === qi) return
    oppLockCueRef.current = qi
    soundManager.playOpponentLock()
  }, [duel?.status, duel?.current_question_index, duel?.answers, duel?.players, uid, isObserver])

  useEffect(() => {
    if (isObserver || duel?.status !== 'playing') return
    const sec = Math.ceil(timerPct * (activeDurationMs / 1000))
    if (sec > 0 && sec <= 5) {
      const now = Date.now()
      if (now - lastTickTimeRef.current >= 950) {
        lastTickTimeRef.current = now
        soundManager.playTick()
      }
    }
  }, [timerPct, duel?.status, activeDurationMs, isObserver])

  useGamePresence(duelId, !!uid && !isObserver && duel?.status !== 'finished' && !loadError)





  useEffect(() => {
    if (!duel) return
    const accepted = duel.answers?.[duel.current_question_index]?.[uid]
  // eslint-disable-next-line react-hooks/set-state-in-effect -- derives local state from the duel snapshot; moving it risks live-game regressions
    setSelectedChoice(accepted?.selected_choice ?? null)
    setHasAnswered(!!accepted)
    hasAnsweredRef.current = !!accepted
    revealInProgressRef.current = false
    nextInProgressRef.current   = false
    questionLocalStartRef.current = Date.now()
    revealLocalStartRef.current   = 0
  }, [duel?.current_question_index, uid])

  useEffect(() => {
    if (duel?.status === 'revealing' && revealLocalStartRef.current === 0) {
      revealLocalStartRef.current = Date.now()
    }
  }, [duel?.status])

  // Auto-start transition: the first tab to reach its 5s mark flips
  // waiting → playing; everyone else sees the flipped status.
  //
  // Claimed on `status` and then the clock, rather than in one transaction over
  // the whole duel node. A participant can no longer write that node — the same
  // grant reached `players/{me}/score` — so the two fields it actually needs are
  // written as two children. `status` is still the atomic claim, so only one tab
  // ever starts the match.


  // VS countdown display, derived from the duel's server creation timestamp
  // (written when the duel is launched) instead of a per-device local timer, so
  // both players see the same 5-4-3-2-1 regardless of when each tab opened.
  useEffect(() => {
    if (!duel || duelPath === 'duels' || duel.status !== 'waiting') {
  // eslint-disable-next-line react-hooks/set-state-in-effect -- tick is driven by the interval; initial value set synchronously by design
      setStartCountdown(null)
      return
    }
    const anchor = duel.created_at || 0
    const tick   = () => {
      const remaining = Math.max(0, 5 - Math.floor((serverNow() - anchor) / 1000))
      setStartCountdown(remaining)
    }
    if (anchor > 0) tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [duel?.status, duel?.created_at, duelPath, serverNow])

  useEffect(()=>{if(!duelId)return;return duelService.watch(duelId,data=>{setDuel(data);setLoading(false);setLoadError(null);if(!isObserver&&data?.players&&uid){const opponent=Object.keys(data.players).find(p=>p!==uid);if(opponent){setWatchOpponentUid(opponent);setOpponentConnected(data.presence?.players?.[opponent]?.online!==false);const deadline=data.presence?.players?.[opponent]?.disconnect_deadline_at;setDisconnectCountdown(deadline?Math.max(0,Math.ceil((deadline-serverNow())/1000)):null);}const mine=data.answers?.[data.current_question_index]?.[uid];if(mine){setSelectedChoice(mine.selected_choice);setHasAnswered(true);hasAnsweredRef.current=true}}if(data?.status==='finished'){localStorage.removeItem('activeDuelId');if(onFinished)onFinished();else navigate(`/duel/results/${duelId}`,{replace:true})}},error=>{setLoadError(error.message);setLoading(false)})},[duelId,navigate,uid,isObserver,onFinished])

  useEffect(() => {
    const opponent = Object.keys(duel?.players || {}).find(id => id !== uid)
    const presence = duel?.presence?.players?.[opponent]
    if (isObserver || presence?.online !== false || !presence.disconnect_deadline_at) {
  // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the timer when not playing; behavior must stay identical
      setDisconnectCountdown(null)
      return
    }
    const tick = () => setDisconnectCountdown(Math.max(0, Math.ceil((presence.disconnect_deadline_at - serverNow()) / 1000)))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [duel?.presence, uid, isObserver, serverNow])





  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/preserve-manual-memoization -- timer reset in a live game effect
  useEffect(()=>{if(timerIntervalRef.current)clearInterval(timerIntervalRef.current);if(!duel||duel.status!=='playing'){setTimerPct(1);return}const tick=()=>{const remaining=duel.is_paused?duel.paused_remaining_ms:duel.deadline_at?duel.deadline_at-serverNow():activeDurationMs-(serverNow()-duel.question_started_at);setTimerPct(Math.max(0,Math.min(1,remaining/activeDurationMs)))};tick();timerIntervalRef.current=setInterval(tick,200);return()=>clearInterval(timerIntervalRef.current)},[duel?.status,duel?.deadline_at,duel?.question_started_at,duel?.is_paused,duel?.paused_remaining_ms,serverNow,activeDurationMs])





  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- callbacks depend on duel snapshot; compiler cannot infer, behavior verified as-is
  const submitAnswer=useCallback(async choice=>{if(isObserver||hasAnswered||!duel||duel.status!=='playing'||duel.is_paused||!uid)return;soundManager.playButtonClick();setSelectedChoice(choice);setHasAnswered(true);hasAnsweredRef.current=true;try{await duelService.answer(duelId,duel,choice);track('answer_result',{ok:true})}catch(error){setSelectedChoice(null);setHasAnswered(false);hasAnsweredRef.current=false;track('answer_result',{ok:false,status:Number(error?.status)||0});alert(error.message)}},[isObserver,hasAnswered,duel,uid,duelId])

  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- see above
  const handleForfeit=useCallback(async()=>{if(actionLoading)return;setActionLoading(true);setConfirmAction(null);try{await duelService.forfeit(duelId,duel)}catch(error){alert(error.message);setActionLoading(false)}},[actionLoading,duelId,duel])

  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- see above
  const handleSurrender=useCallback(async()=>{if(actionLoading)return;setActionLoading(true);setConfirmAction(null);try{await duelService.surrender(duelId,duel)}catch(error){alert(error.message);setActionLoading(false)}},[actionLoading,duelId,duel])

  /* ── Loading ────────────────────────────────────────────────────────────── */
  if (loadError) {
    return <div className="paper-grain ar" dir="rtl" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24 }}>
      <p role="alert">{loadError}</p>
      <button onClick={() => navigate('/player/decks')} style={{ padding: '12px 24px', background: 'var(--ink)', color: 'var(--paper)', border: '1px solid var(--ink)', cursor: 'pointer' }}>الرجوع للبنوك</button>
    </div>
  }
  if (loading || !duel) {
    return (
      <div style={{ minHeight: '100svh', background: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="40" height="40" viewBox="0 0 100 100" fill="none" style={{ animation: 'mr-spin-slow 10s linear infinite' }}>
          <circle cx="50" cy="50" r="46" stroke="var(--rule)" strokeWidth="1" />
          <circle cx="50" cy="50" r="36" stroke="var(--ink)" strokeWidth="1.5" />
          <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
            fontFamily="Fraunces, Georgia, serif" fontSize="22" fontWeight="500" fill="var(--ink)">MR</text>
        </svg>
        <style>{`@keyframes mr-spin-slow { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  const qi             = duel.current_question_index ?? 0
  const question       = duel.questions?.[qi]
  const players        = duel.players || {}
  const playerUids     = Object.keys(players)
  const myPlayer       = players[uid]
  const opponentUid    = playerUids.find(p => p !== uid)
  const opponentPlayer = opponentUid ? players[opponentUid] : null

  /* ── Tournament duel — "about to start" waiting screen ─────────────────── */
  if (duelPath !== 'duels' && duel.status === 'waiting') {
    const roundLabel = tournamentBadge?.split(' — ')[1]?.trim() || ''
    return (
      <div style={{
        minHeight: '100svh', background: 'var(--paper)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 32, padding: 24,
      }}>
        {isObserver && (
          <span className="folio" style={{ border: '1px solid var(--gold)', padding: '4px 12px', color: 'var(--gold)', letterSpacing: '0.2em' }}>
            OBSERVER MODE
          </span>
        )}
        {tournamentBadge && (
          <span className="folio" style={{ border: '1px solid var(--gold)', padding: '4px 12px', color: 'var(--gold)', letterSpacing: '0.15em' }}>
            🏆 {tournamentBadge}
          </span>
        )}

        {/* VS display */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <PlayerPill player={myPlayer}       score={0} align="right" />
          <span style={{ fontFamily: 'var(--mono)', fontSize: 14, fontWeight: 700, color: 'var(--ink-3)', letterSpacing: '0.1em' }}>VS</span>
          <PlayerPill player={opponentPlayer} score={0} align="left" />
        </div>

        <VsStory intro={vsIntro} myUid={uid} oppUid={opponentUid} />

        {/* Round label */}
        {roundLabel && (
          <span className="ar" style={{
            fontSize: 13, fontWeight: 600, color: 'var(--gold)',
            border: '1px solid var(--gold)', padding: '5px 16px', borderRadius: 999,
          }}>
            {roundLabel}
          </span>
        )}

        {/* Countdown */}
        <div style={{ textAlign: 'center' }}>
          {startCountdown !== null ? (
            <p style={{
              fontFamily: 'var(--serif)', fontSize: 96, fontWeight: 400, lineHeight: 1,
              color: startCountdown === 0 ? 'var(--burgundy)' : 'var(--ink)',
              margin: '0 0 8px',
            }}>
              {startCountdown === 0 ? 'Go!' : startCountdown}
            </p>
          ) : (
            <div style={{ position: 'relative', width: 60, height: 60, margin: '0 auto 8px' }}>
              <svg width="60" height="60" viewBox="0 0 100 100" fill="none"
                style={{ animation: 'mr-spin-slow 10s linear infinite' }}>
                <circle cx="50" cy="50" r="46" stroke="var(--rule)" strokeWidth="1" />
                <circle cx="50" cy="50" r="36" stroke="var(--ink)" strokeWidth="1.5" />
              </svg>
              <style>{`@keyframes mr-spin-slow { to { transform: rotate(360deg); } }`}</style>
            </div>
          )}
          <p className="ar" style={{ fontSize: 13, color: 'var(--ink-3)', margin: 0 }}>
            {startCountdown === null ? 'جارٍ التحضير…' : startCountdown > 0 ? 'تبدأ المباراة خلال…' : 'انطلق!'}
          </p>
        </div>
      </div>
    )
  }

  const isRevealing    = duel.status === 'revealing'
  const currentAnswers = duel.answers?.[qi] || {}
  const myAnswer       = currentAnswers[uid]
  const opponentAnswer = opponentUid ? currentAnswers[opponentUid] : null
  const correctReveal  = currentAnswers.correct_reveal ?? question?.correct ?? null
  // In a tournament duel the answer is resolved server-side, so there is a beat
  // between entering the reveal phase and correct_reveal landing. Painting the
  // player's pick red during that beat would tell them they were wrong before
  // anything has actually been decided.
  const awaitingResult = isRevealing && correctReveal == null

  // On the reveal, say who got there first. The server stamps
  // reaction_ms_server on a tournament duel, so prefer it over the number the
  // tabs reported; a regular duel still only has the client's own measure.
  const reactionOf = a => {
    const ms = a?.reaction_ms_server ?? a?.reaction_time_ms
    return typeof ms === 'number' && ms >= 0 ? ms : null
  }
  const oppSpeedNote = (() => {
    if (!isRevealing || isObserver) return null
    const mine = reactionOf(myAnswer)
    const theirs = reactionOf(opponentAnswer)
    if (!opponentAnswer) return 'مجابش'
    if (mine == null || theirs == null) return null
    const gap = Math.abs(mine - theirs) / 1000
    if (gap < 0.05) return 'في نفس اللحظة'
    return theirs < mine
      ? `أسرع منك بـ ${gap.toFixed(1)} ث`
      : `أبطأ منك بـ ${gap.toFixed(1)} ث`
  })()
  const timeLeftSec    = Math.ceil(timerPct * (activeDurationMs / 1000))

  function choiceStyle(i) {
    if (!isRevealing && !hasAnswered) {
      return {
        background: 'var(--paper)', color: 'var(--ink)',
        border: '1px solid var(--rule)', borderBottomWidth: 2, borderBottomColor: 'var(--ink)',
        cursor: 'pointer',
      }
    }
    if (!isRevealing && hasAnswered) {
      if (i === selectedChoice) return { background: 'var(--ink)', color: 'var(--paper)', border: '1px solid var(--ink)' }
      return { background: 'var(--paper)', color: 'var(--ink-4)', border: '1px solid var(--rule)', opacity: 0.35 }
    }
    if (awaitingResult) {
      if (i === selectedChoice) return { background: 'var(--ink)', color: 'var(--paper)', border: '1px solid var(--ink)' }
      return { background: 'var(--paper)', color: 'var(--ink-4)', border: '1px solid var(--rule)', opacity: 0.35 }
    }
    const isCorrect   = i === correctReveal
    const wasMyChoice = i === myAnswer?.selected_choice
    if (isCorrect) return { background: 'color-mix(in srgb, var(--success) 10%, var(--paper))', border: '2px solid var(--success)', color: 'var(--ink)' }
    if (wasMyChoice && !isCorrect) return { background: 'color-mix(in srgb, var(--alert) 10%, var(--paper))', border: '2px solid var(--alert)', color: 'var(--ink)' }
    return { background: 'var(--paper)', color: 'var(--ink-4)', border: '1px solid var(--rule)', opacity: 0.3 }
  }

  function choiceLetterStyle(i) {
    const accents = ['var(--choice-a)', 'var(--choice-b)', 'var(--choice-c)', 'var(--choice-d)']
    const accent = accents[i] || 'var(--ink-3)'
    if (!isRevealing && !hasAnswered) return { border: `1px solid ${accent}`, color: accent, background: `color-mix(in srgb, ${accent} 8%, transparent)` }
    if (!isRevealing && i === selectedChoice) return { border: '1px solid var(--paper-2)', color: 'var(--paper)', background: 'transparent' }
    if (awaitingResult) {
      if (i === selectedChoice) return { border: '1px solid var(--ink)', background: 'var(--ink)', color: 'var(--paper)' }
      return { border: '1px solid var(--rule)', color: 'var(--ink-4)', background: 'transparent' }
    }
    const isCorrect   = i === correctReveal
    const wasMyChoice = i === myAnswer?.selected_choice
    if (isCorrect)   return { border: '1px solid var(--success)', background: 'var(--success)', color: '#F4F1EA' }
    if (wasMyChoice) return { border: '1px solid var(--alert)', background: 'var(--alert)', color: '#F4F1EA' }
    return { border: '1px solid var(--rule)', color: 'var(--ink-4)', background: 'transparent' }
  }

  return (
    <div style={{ minHeight: '100svh', background: 'var(--paper)', display: 'flex', flexDirection: 'column' }} dir="rtl">

      {/* Tournament badge */}
      {tournamentBadge && (
        <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--rule)', textAlign: 'center' }}>
          <span className="folio" style={{ color: 'var(--gold)', letterSpacing: '0.15em' }}>🏆 {tournamentBadge}</span>
        </div>
      )}

      {/* Tiebreaker banner */}
      {duel.is_tiebreaker && (
        <div style={{ padding: '7px 16px', borderBottom: '1px solid var(--gold)', background: 'rgba(176,137,68,0.06)', textAlign: 'center' }}>
          <span className="ar" style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)' }}>⚡ سؤال فاصل!</span>
        </div>
      )}

      {/* Observer banner */}
      {isObserver && (
        <div style={{ padding: '7px 16px', borderBottom: '1px solid var(--rule)', background: 'var(--paper-2)', textAlign: 'center' }}>
          <span className="folio" style={{ color: 'var(--ink-3)', letterSpacing: '0.2em' }}>OBSERVER MODE — لا يمكنك الإجابة</span>
        </div>
      )}

      {/* Disconnect banner */}
      {!isObserver && !opponentConnected && disconnectCountdown !== null && (
        <div style={{
          padding: '10px 16px', borderBottom: '1px solid var(--gold)',
          background: 'rgba(176,137,68,0.06)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <WifiOff size={14} style={{ color: 'var(--gold)', flexShrink: 0 }} />
            <div>
              <p className="ar" style={{ fontWeight: 600, fontSize: 13, color: 'var(--gold)', margin: 0 }}>خصمك انقطع الاتصال</p>
              <p className="ar" style={{ fontSize: 11, color: 'var(--ink-3)', margin: 0 }}>ستفوز تلقائياً إذا لم يعد خلال</p>
            </div>
          </div>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 24, fontWeight: 700, color: 'var(--gold)', flexShrink: 0 }}>
            {disconnectCountdown}s
          </span>
        </div>
      )}

      {/* ── Top bar: player pills + question counter + timer ──────────── */}
      <div style={{
        padding: '12px 16px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
        borderBottom: '1px solid var(--rule)', background: 'var(--paper)',
      }}>
        <PlayerPill player={myPlayer} score={myPlayer?.score} align="right" />

        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, flexShrink: 0,
          padding: '4px 12px', border: '1px solid var(--rule)', borderRadius: 'var(--r-sm)',
          background: 'var(--paper-2)', minWidth: 68,
        }}>
          <span dir="ltr" style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>
            {qi + 1}/{duel.total_questions}
          </span>
          <span style={{
            fontFamily: 'var(--mono)', fontSize: isObserver ? 14 : 20, fontWeight: 700, lineHeight: 1.1,
            color: isObserver ? 'var(--ink-4)' : timeLeftSec <= 5 ? 'var(--alert)' : 'var(--ink)',
          }}>
            {duel.status === 'revealing' ? '✓' : timeLeftSec}
          </span>
        </div>

        <PlayerPill
          player={opponentPlayer}
          score={opponentPlayer?.score}
          align="left"
          locked={!isObserver && !isRevealing ? !!opponentAnswer : null}
          note={oppSpeedNote}
        />
      </div>

      {/* Timer bar */}
      {!isObserver && <TimerBar pct={duel.status === 'revealing' ? 0 : timerPct} />}

      {duel.is_paused && (
        <div style={{
          background: 'color-mix(in srgb, var(--gold) 12%, var(--paper))', borderBottom: '1px solid var(--gold)',
          padding: '8px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          <span style={{ fontSize: 14 }}>⏸</span>
          <span className="ar" style={{ color: 'var(--gold)', fontWeight: 700, fontSize: 13 }}>
            تم إيقاف المواجهة مؤقتاً بواسطة منظم البطولة — الوقت متوقف تماماً
          </span>
        </div>
      )}

      {/* ── Question + choices ────────────────────────────────────────── */}
      <div dir={duel.force_rtl ? 'rtl' : 'ltr'} style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        width: '100%', maxWidth: 700, margin: '0 auto',
        padding: '18px 16px 104px', gap: 14, overflowY: 'auto',
      }}>

        {/* Question card */}
        <div style={{
          border: '1px solid var(--rule)', borderBottom: '2px solid var(--ink)',
          borderRadius: 'var(--r-sm)', padding: 'clamp(16px, 3vw, 22px)',
          background: 'var(--paper)', boxShadow: 'var(--shadow-1)',
        }}>
          <p dir={duel.force_rtl ? 'rtl' : 'auto'} style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(16px, 2.6vw, 19px)', fontWeight: 500, color: 'var(--ink)', margin: 0, lineHeight: 1.6, textAlign: 'start' }}>
            <MathText text={question?.question} dir={duel.force_rtl ? 'rtl' : 'auto'} />
          </p>
          {question?.image_url && (
            <img src={question.image_url} alt="question" style={{ marginTop: 14, width: '100%', maxHeight: 210, objectFit: 'contain', border: '1px solid var(--rule)', borderRadius: 'var(--r-xs)', background: 'var(--paper-2)' }} />
          )}
        </div>

        {/* Reveal mini-result */}
        {isRevealing && (
          <div style={{
            border: '1px solid var(--rule)', borderRadius: 'var(--r-sm)', padding: '12px 16px',
            background: 'var(--paper-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 32,
          }}>
            {[
              { label: 'أنت', answer: myAnswer },
              { label: 'خصمك', answer: opponentAnswer },
            ].map(({ label, answer }, idx) => (
              <div key={idx} style={{ textAlign: 'center' }}>
                <p className="ar" style={{ fontSize: 11, color: 'var(--ink-3)', margin: '0 0 4px', textAlign: 'center' }}>{label}</p>
                {answer ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 14, fontWeight: 700, color: answer.is_correct ? 'var(--success)' : 'var(--alert)' }}>
                      {answer.is_correct ? '✓' : '✗'}
                    </span>
                    {answer.is_correct && answer.points_earned != null && (
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700, color: answer.points_earned === 1 ? 'var(--gold)' : 'var(--success)' }}>
                        +{answer.points_earned}
                      </span>
                    )}
                    {reactionOf(answer) != null && (
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)' }}>
                        {reactionOf(answer)}ms
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="ar" style={{ fontSize: 11, color: 'var(--ink-4)' }}>لم يجب</span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Choices */}
        <div dir={duel.force_rtl ? 'rtl' : 'ltr'} className="mr-choice-grid">
          {(question?.choices || []).map((choice, i) => (
            <button
              key={i}
              onClick={() => submitAnswer(i)}
              disabled={hasAnswered || isRevealing}
              style={{
                width: '100%', minHeight: 54, display: 'flex', alignItems: 'center', gap: 12,
                padding: '13px 14px', borderRadius: 'var(--r-sm)',
                transition: 'background 140ms var(--ease-out), opacity 150ms, border-color 140ms',
                ...choiceStyle(i),
              }}
            >
              <span style={{
                width: 28, height: 28, flexShrink: 0, borderRadius: 'var(--r-xs)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700,
                ...choiceLetterStyle(i),
              }}>
                {!awaitingResult && isRevealing && i === correctReveal ? '✓' :
                 !awaitingResult && isRevealing && i === myAnswer?.selected_choice && i !== correctReveal ? '✗' :
                 String.fromCharCode(65 + i)}
              </span>
              <span dir={duel.force_rtl ? 'rtl' : 'auto'} style={{ flex: 1, fontFamily: 'var(--serif)', fontSize: 14.5, fontWeight: 500, lineHeight: 1.45, textAlign: 'start' }}>
                <MathText text={choice} dir={duel.force_rtl ? 'rtl' : 'auto'} />
              </span>
            </button>
          ))}
        </div>

        {/* The server is resolving the answer */}
        {awaitingResult && (
          <div style={{ textAlign: 'center', marginTop: 10 }}>
            <span className="ar" style={{ fontFamily: 'var(--arabic)', fontSize: 13, color: 'var(--ink-3)' }}>
              بيتم التحقق من الإجابة…
            </span>
          </div>
        )}

        {/* Waiting for opponent */}
        {hasAnswered && !isRevealing && (
          <div style={{ textAlign: 'center', padding: '6px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--burgundy)', animation: 'mr-dot-pulse 1.6s ease-in-out infinite' }} />
            <span className="ar" style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>في انتظار الخصم…</span>
          </div>
        )}
      </div>

      {/* ── Exit / surrender + sound bar ───────────────────────────────── */}
      {!isObserver && (
        <div style={{
          borderTop: '1px solid var(--rule)', padding: '10px 16px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          background: 'var(--paper)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {duelPath === 'duels' && (
              <button
                onClick={() => setConfirmAction('surrender')}
                disabled={actionLoading}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 5,
                  fontFamily: 'var(--arabic)', fontSize: 12, fontWeight: 500,
                  color: 'var(--ink-3)', opacity: actionLoading ? 0.4 : 1, minHeight: 36,
                }}
              >
                <Flag size={13} />
                استسلام
              </button>
            )}
            {duelPath === 'duels' && <div style={{ width: 1, height: 14, background: 'var(--rule)' }} />}
            <button
              onClick={() => setConfirmAction('forfeit')}
              disabled={actionLoading}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 5,
                fontFamily: 'var(--arabic)', fontSize: 12, fontWeight: 500,
                color: 'var(--ink-3)', opacity: actionLoading ? 0.4 : 1, minHeight: 36,
              }}
            >
              <LogOut size={13} />
              الخروج
            </button>
          </div>
          <SoundToggle showPreviewBtn={true} />
        </div>
      )}

      {/* ── Editorial confirm overlay ─────────────────────────────────── */}
      {confirmAction && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} dir="rtl">
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)' }} onClick={() => setConfirmAction(null)} />
          <div style={{
            position: 'relative', background: 'var(--paper)',
            borderTop: '3px double var(--rule-strong)',
            width: '100%', maxWidth: 400, padding: '24px 20px',
            display: 'flex', flexDirection: 'column', gap: 16,
          }}>
            {confirmAction === 'forfeit' ? (
              <>
                <div style={{ textAlign: 'center' }}>
                  <h3 style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 400, color: 'var(--ink)', margin: '0 0 6px' }}>
                    الخروج من اللعبة؟
                  </h3>
                  <p className="ar" style={{ fontSize: 13, color: 'var(--ink-3)', margin: 0 }}>
                    ستُحسب خسارة حتى لو كنت متقدم بالنقاط
                  </p>
                </div>
                <button onClick={handleForfeit} style={{
                  width: '100%', padding: '13px', background: 'transparent',
                  border: '1px solid var(--alert)', color: 'var(--alert)',
                  fontFamily: 'var(--arabic)', fontSize: 14, fontWeight: 700, cursor: 'pointer',
                }}>
                  تأكيد الخروج
                </button>
              </>
            ) : (
              <>
                <div style={{ textAlign: 'center' }}>
                  <h3 style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 400, color: 'var(--ink)', margin: '0 0 6px' }}>
                    الاستسلام؟
                  </h3>
                  <p className="ar" style={{ fontSize: 13, color: 'var(--ink-3)', margin: 0 }}>
                    ستنتهي اللعبة بتعادل لكلا اللاعبَين
                  </p>
                </div>
                <button onClick={handleSurrender} style={{
                  width: '100%', padding: '13px', background: 'transparent',
                  border: '1px solid var(--gold)', color: 'var(--gold)',
                  fontFamily: 'var(--arabic)', fontSize: 14, fontWeight: 700, cursor: 'pointer',
                }}>
                  تأكيد التعادل
                </button>
              </>
            )}
            <button onClick={() => setConfirmAction(null)} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em',
              textTransform: 'uppercase', color: 'var(--ink-4)', padding: '4px 0',
            }}>
              إلغاء
            </button>
          </div>
        </div>
      )}

    </div>
  )
}
