import { duelService } from '../../services/gameService'
import { tournamentService } from '../../services/tournamentService'
/**
 * TournamentDuelWrapper.jsx
 * Resolves tournament + match context and renders DuelGame with the correct
 * RTDB path (tournament_duels/{tournamentId}) and question duration.
 *
 * After the duel finishes:
 *   1. Waits for the Cloud Function's verdict on the bracket match — the result,
 *      the advancement and the champion are all written server-side; a player
 *      can no longer write a match doc at all
 *   2. Writes a tournament_match entry to the player's own game history
 *   3. Shows a post-match results screen (auto-navigates to wait after 15 s)
 */
import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Navigate } from 'react-router-dom'



import { useAuth } from '../../hooks/useAuth'
import { soundManager } from '../../utils/soundManager'
import DuelGame from '../duel/DuelGame'
import { buildMatchStory } from '../../utils/matchStory'
import { Loader2, Trophy, XCircle, Timer, ArrowRight, Pause, Play } from 'lucide-react'
import { toggleTournamentPause } from '../../utils/tournamentPause'

// ── Host split-screen spectator view ─────────────────────────────────────────
function HostSpectatorView({ tournamentId, duelId, match, onBack }) {
  const [duel, setDuel] = useState(null)
  const [isPausing, setIsPausing] = useState(false)

  const handleTogglePause = async () => {
    if (isPausing || !tournamentId || !duel) return
    setIsPausing(true)
    try {
      await toggleTournamentPause({
        tournamentId,
        isCurrentlyPaused: !!duel.is_paused,
        serverNow: Date.now(),
      })
    } catch (err) {
      console.error('Failed to toggle pause:', err)
      alert('فشل الإيقاف المؤقت: ' + err.message)
    } finally {
      setIsPausing(false)
    }
  }

  useEffect(()=>{if(!duelId)return;return duelService.watch(duelId,setDuel)},[duelId])

  if (!duel) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={24} className="animate-spin" style={{ color: 'var(--ink-3)' }} />
      </div>
    )
  }

  const qi            = duel.current_question_index ?? 0
  const question      = duel.questions?.[qi]
  const answers       = duel.answers?.[qi] || {}
  const correctReveal = answers.correct_reveal ?? null
  const isRevealing   = duel.status === 'revealing'
  const isFinished    = duel.status === 'finished'
  const playerUids    = Object.keys(duel.players || {})
  const uidA = match?.player_a_uid || playerUids[0]
  const uidB = match?.player_b_uid || playerUids[1]
  const playerA = duel.players?.[uidA]
  const playerB = duel.players?.[uidB]
  const ansA = answers[uidA]
  const ansB = answers[uidB]

  const renderPanel = (player, answer) => {
    if (!player) return <div style={{ flex: 1 }} />
    const hasAnswered = answer?.selected_choice !== undefined && answer?.selected_choice !== null
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
        {/* Player header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          padding: '8px 10px', border: '1px solid var(--rule)', background: 'var(--paper-2)',
          borderRadius: 4,
        }}>
          {player.avatar_url && (
            <img src={player.avatar_url} style={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0 }} alt="" />
          )}
          <span className="ar" style={{ fontFamily: 'var(--serif)', fontSize: 13, fontWeight: 500, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {player.nickname}
          </span>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 15, fontWeight: 700, color: 'var(--navy)', flexShrink: 0 }}>
            {player.score ?? 0}
          </span>
        </div>

        {/* Choices */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {question?.choices?.map((choice, idx) => {
            const isSelected = hasAnswered && answer.selected_choice === idx
            const isCorrect  = isRevealing && idx === correctReveal
            const isWrong    = isRevealing && isSelected && !isCorrect

            let borderColor = 'var(--rule)'
            let bg = 'var(--paper-2)'
            let textColor = 'var(--ink-3)'

            if (isCorrect)       { borderColor = 'var(--success)'; bg = 'color-mix(in srgb, var(--success) 10%, var(--paper))'; textColor = 'var(--success)' }
            else if (isWrong)    { borderColor = 'var(--alert)';   bg = 'color-mix(in srgb, var(--alert) 8%, var(--paper))';   textColor = 'var(--alert)' }
            else if (isSelected) { borderColor = 'var(--navy)';    bg = 'color-mix(in srgb, var(--navy) 8%, var(--paper))';   textColor = 'var(--navy)' }

            return (
              <div key={idx} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '7px 10px', border: `1px solid ${borderColor}`,
                background: bg, borderRadius: 4, transition: 'all 150ms',
              }}>
                <span style={{
                  width: 20, height: 20, borderRadius: 2, flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: 'var(--mono)', fontSize: 10, fontWeight: 700,
                  background: isCorrect ? 'var(--success)' : isWrong ? 'var(--alert)' : isSelected ? 'var(--navy)' : 'var(--rule)',
                  color: (isCorrect || isWrong || isSelected) ? 'white' : 'var(--ink-4)',
                }}>
                  {String.fromCharCode(65 + idx)}
                </span>
                <span style={{ fontFamily: 'var(--sans)', fontSize: 12, color: textColor, lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {choice}
                </span>
              </div>
            )
          })}
        </div>

        {/* Status */}
        <div className="folio" style={{
          textAlign: 'center', fontSize: 9, padding: '4px 0',
          color: isFinished ? 'var(--ink-4)' : hasAnswered ? 'var(--success)' : 'var(--ink-4)',
        }}>
          {isFinished ? 'DONE' : hasAnswered ? 'ANSWERED' : 'WAITING…'}
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column' }} dir="rtl">
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 16px', borderBottom: '1px solid var(--rule)',
        background: 'var(--paper-2)',
      }}>
        <button
          onClick={onBack}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--sans)', fontSize: 13, color: 'var(--ink-3)',
          }}
        >
          <ArrowRight size={14} />
          <span className="ar">الـ Bracket</span>
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            onClick={handleTogglePause}
            disabled={isPausing}
            style={{
              display: 'flex', alignItems: 'center', gap: 5, padding: '3px 8px',
              border: `1px solid ${duel.is_paused ? 'var(--gold)' : 'var(--rule)'}`,
              background: duel.is_paused ? 'rgba(176,137,68,0.15)' : 'none',
              color: duel.is_paused ? 'var(--gold)' : 'var(--ink)',
              cursor: isPausing ? 'wait' : 'pointer',
              fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.08em',
              borderRadius: 4, fontWeight: duel.is_paused ? 700 : 500,
            }}
          >
            {duel.is_paused ? <Play size={10} /> : <Pause size={10} />}
            {duel.is_paused ? 'RESUME' : 'PAUSE'}
          </button>
          <span className="ar folio" style={{ color: 'var(--gold)', fontSize: 9 }}>SPECTATING</span>
          <span className="folio" style={{ color: 'var(--ink-4)', fontSize: 9 }}><span dir="ltr">{qi + 1}/{duel.total_questions}</span></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Timer size={12} style={{ color: 'var(--ink-4)' }} />
          <span className="folio" style={{ color: 'var(--ink-4)', fontSize: 9 }}>
            {isRevealing ? 'REVEAL' : isFinished ? 'DONE' : duel.status === 'waiting' ? 'WAIT' : 'LIVE'}
          </span>
        </div>
      </div>

      {duel.is_paused && (
        <div style={{
          background: 'rgba(176,137,68,0.15)', borderBottom: '1px solid var(--gold)',
          padding: '8px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          <span style={{ fontSize: 14 }}>⏸</span>
          <span className="ar" style={{ color: 'var(--gold)', fontWeight: 700, fontSize: 13 }}>
            تم إيقاف المواجهة مؤقتاً — الزمن متوقف بالكامل
          </span>
        </div>
      )}

      {/* Question */}
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--rule)', background: 'var(--paper-2)' }}>
        <p className="ar" style={{ fontFamily: 'var(--sans)', fontSize: 14, fontWeight: 500, color: 'var(--ink)', textAlign: 'center', lineHeight: 1.6, margin: 0 }}>
          {question?.question || '—'}
        </p>
        {question?.image_url && (
          <img
            src={question.image_url}
            alt=""
            style={{
              marginTop: 10, width: '100%', maxHeight: 130,
              objectFit: 'contain', border: '1px solid var(--rule)', borderRadius: 4,
            }}
          />
        )}
      </div>

      {/* Split panels */}
      <div style={{ flex: 1, display: 'flex', gap: 10, padding: 14, overflowY: 'auto' }}>
        {renderPanel(playerA, ansA)}
        <div style={{ width: 1, background: 'var(--rule)', alignSelf: 'stretch', flexShrink: 0 }} />
        {renderPanel(playerB, ansB)}
      </div>

      {/* Score footer */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 24px', borderTop: '1px solid var(--rule)', background: 'var(--paper-2)',
      }}>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 28, fontWeight: 700, color: 'var(--navy)' }}>{playerA?.score ?? 0}</span>
        <span className="folio" style={{ color: 'var(--ink-4)', fontSize: 9 }}>
          {isFinished ? 'FINISHED' : isRevealing ? 'REVEAL' : 'LIVE'}
        </span>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 28, fontWeight: 700, color: 'var(--navy)' }}>{playerB?.score ?? 0}</span>
      </div>
    </div>
  )
}

// ── Round label helper ────────────────────────────────────────────────────────
function getRoundLabel(round, totalRounds) {
  if (!round) return ''
  if (!totalRounds) return `الجولة ${round}`
  if (round === totalRounds)     return 'النهائي'
  if (round === totalRounds - 1) return 'نصف النهائي'
  if (round === totalRounds - 2) return 'ربع النهائي'
  return `الجولة ${round}`
}

/**
 * Wait for the Cloud Function's verdict on this match.
 *
 * Resolves with the finalised match doc, or null if it has not landed in time —
 * the caller then falls back to the wait screen rather than inventing a result.
 * `_finalize_match` runs off the duel node's status write, and that trigger has
 * been warm all match long (it fires on every question), so this is normally a
 * second or two.
 */
function awaitVerdict(tournamentId, matchId, timeoutMs = 45000) {
  return new Promise(resolve=>{let done=false;let close=()=>{};const finish=value=>{if(done)return;done=true;clearTimeout(timer);close();resolve(value)};const timer=setTimeout(()=>finish(null),timeoutMs);close=tournamentService.watch(tournamentId,data=>{const match=data.bracket_matches?.find(m=>(m.match_id||m.id)===matchId);if(match?.status==='finished'&&match.winner_uid)finish(match)},()=>finish(null))})
}

export default function TournamentDuelWrapper() {
  const { tournamentId, matchId } = useParams()
  const navigate   = useNavigate()
  const { session, profile } = useAuth()

  const [ready,       setReady]       = useState(false)
  const [match,       setMatch]       = useState(null)
  const [tournament,  setTournament]  = useState(null)
  const [duelId,      setDuelId]      = useState(null)
  const [error,       setError]       = useState(null)
  const [matchResult,    setMatchResult]    = useState(null)
  const [autoNavSeconds, setAutoNavSeconds] = useState(null)
  const [nextOpponent,   setNextOpponent]   = useState(null)
  const [settling,       setSettling]       = useState(false)
  const [vsIntro,        setVsIntro]        = useState(null)

  // Live subscription rather than a single read: arriving a moment before the
  // duel_id is written used to dead-end on "لم تبدأ المباراة بعد" with no retry.
  useEffect(()=>{if(!tournamentId||!matchId)return;return tournamentService.watch(tournamentId,data=>{setTournament(data.tournament);const match=data.bracket_matches?.find(m=>(m.match_id||m.id)===matchId);if(!match){setError('لم يتم العثور على المباراة');return}setMatch(match);if(match.duel_id){setDuelId(match.duel_id);setReady(true);setError(null)}},error=>setError(error.message))},[tournamentId,matchId])

  useEffect(() => {
    if (matchResult === null || autoNavSeconds === null) return
    if (autoNavSeconds <= 0) {
      navigate(`/tournament/${tournamentId}/wait`, { replace: true })
      return
    }
    const t = setTimeout(() => setAutoNavSeconds(s => s - 1), 1000)
    return () => clearTimeout(t)
  }, [matchResult, autoNavSeconds, tournamentId, navigate])

  // Resolve the next-round opponent for the winner screen. Single Firestore read
  // on the next match (not an RTDB tournament_duels subscription): after both
  // sibling matches finish, one slot is the advancing winner and the other is
  // their next opponent.
  useEffect(()=>{if(!matchResult||!match?.next_match_id)return;let active=true;tournamentService.get(tournamentId).then(data=>{if(!active)return;const next=data.bracket_matches?.find(m=>(m.match_id||m.id)===match.next_match_id);const slot=(match.match_number??1)%2===1?'player_b_name':'player_a_name';setNextOpponent(next?.[slot]||null)}).catch(()=>{});return()=>{active=false}},[matchResult,match,tournamentId])

  // ── The story the players get during the 5s VS countdown ──────────────────
  // Where each of them came from and what the winner walks away with. Read once
  // per match: the two qualifier results, and the bracket for the round before
  // this one.
  useEffect(()=>{if(!ready||!match||!tournament)return;let active=true;tournamentService.get(tournamentId).then(data=>{if(!active)return;const ranks=Object.fromEntries((data.ffa_results||[]).map(r=>[r.uid,r.rank]));setVsIntro(buildMatchStory(match,data.bracket_matches||[],ranks,tournament.total_rounds))}).catch(()=>{});return()=>{active=false}},[ready,match,tournament,tournamentId])

  const uid = session?.uid
  const isHostOrOwner = ready && tournament &&
    (tournament.host_id === uid || profile?.role === 'owner')
  const isPlayerInMatch = ready && match &&
    (match.player_a_uid === uid || match.player_b_uid === uid)

  const handleFinished=useCallback(async()=>{if(!isPlayerInMatch){navigate(`/tournament/${tournamentId}/bracket`,{replace:true});return}if(settling||matchResult)return;setSettling(true);try{const verdict=await awaitVerdict(tournamentId,matchId);if(!verdict){navigate(`/tournament/${tournamentId}/wait`,{replace:true});return}const isA=uid===verdict.player_a_uid;const winner=verdict.winner_uid===uid;setMatchResult({isWinner:winner,myScore:(isA?verdict.player_a_score:verdict.player_b_score)??0,opponentScore:(isA?verdict.player_b_score:verdict.player_a_score)??0,opponentName:isA?verdict.player_b_name:verdict.player_a_name,round:verdict.round,isFinal:!verdict.next_match_id,tieBreaker:verdict.tie_broken_by??null,hadTiebreaker:verdict.had_tiebreaker===true});setAutoNavSeconds(15);if(!verdict.next_match_id&&winner)soundManager.playChampion();else if(winner)soundManager.playVictory();else soundManager.playDefeat()}catch{navigate(`/tournament/${tournamentId}/wait`,{replace:true})}finally{setSettling(false)}},[isPlayerInMatch,settling,matchResult,tournamentId,matchId,navigate,uid])

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div style={{
        minHeight: '100vh', background: 'var(--paper)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 16, padding: 24,
      }} dir="rtl">
        <p className="ar" style={{ fontFamily: 'var(--sans)', fontSize: 15, color: 'var(--alert)', textAlign: 'center' }}>{error}</p>
        <button
          onClick={() => navigate(`/tournament/${tournamentId}/wait`)}
          style={{
            padding: '10px 24px', border: '1px solid var(--rule)', borderRadius: 4,
            background: 'var(--paper-2)', color: 'var(--ink-3)',
            fontFamily: 'var(--sans)', fontSize: 14, cursor: 'pointer',
          }}
        >
          <span className="ar">عودة</span>
        </button>
      </div>
    )
  }

  // ── Loading ───────────────────────────────────────────────────────────────
  if (!ready || !tournament) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={28} className="animate-spin" style={{ color: 'var(--ink-3)' }} />
      </div>
    )
  }

  // ── Awaiting the official verdict ─────────────────────────────────────────
  // The scores are in but the result is not the players' to declare. This beat
  // belongs to the server, so it is shown as one: the judgement is being sealed.
  if (settling) {
    return (
      <div className="paper-grain" style={{
        minHeight: '100vh', background: 'var(--paper)', color: 'var(--ink)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 18, padding: 24,
      }} dir="rtl">
        <div className="folio" style={{ color: 'var(--ink-4)' }}>FINAL VERDICT</div>
        <Loader2 size={26} className="animate-spin" style={{ color: 'var(--gold)' }} />
        <p className="ar" style={{
          fontFamily: 'var(--serif)', fontSize: 18, fontWeight: 500,
          color: 'var(--ink)', margin: 0, textAlign: 'center',
        }}>
          جاري اعتماد النتيجة
        </p>
        <p className="ar" style={{
          fontFamily: 'var(--sans)', fontSize: 12, color: 'var(--ink-3)',
          margin: 0, textAlign: 'center', maxWidth: 260, lineHeight: 1.7,
        }}>
          النتيجة بتتحسب على السيرفر — ثواني وتظهر
        </p>
      </div>
    )
  }

  // ── Post-match results screen ─────────────────────────────────────────────
  if (matchResult) {
    const roundLabel = getRoundLabel(matchResult.round, tournament?.total_rounds)
    const isWinner   = matchResult.isWinner
    const isFinal    = matchResult.isFinal

    const outcomeColor    = isWinner ? 'var(--gold)' : 'var(--alert)'
    const outcomeBorder   = isWinner ? 'var(--gold)' : 'var(--alert)'
    const outcomeBg       = isWinner
      ? 'color-mix(in srgb, var(--gold) 6%, var(--paper))'
      : 'color-mix(in srgb, var(--alert) 6%, var(--paper))'

    const outcomeText = isFinal
      ? (isWinner ? 'أنت بطل البطولة' : 'المركز الثاني')
      : (isWinner ? 'تأهلت للجولة القادمة' : 'خرجت من البطولة')

    return (
      <div className="paper-grain" style={{
        minHeight: '100vh', background: 'var(--paper)', color: 'var(--ink)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }} dir="rtl">
        <div style={{ width: '100%', maxWidth: 360, display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Tournament label */}
          <div style={{ textAlign: 'center' }}>
            <div className="folio" style={{ color: 'var(--ink-4)', marginBottom: 4 }}>TOURNAMENT</div>
            <p className="ar" style={{ fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 500, color: 'var(--ink)', margin: 0 }}>
              {tournament?.title}
            </p>
            <p className="ar folio" style={{ color: 'var(--ink-4)', marginTop: 4, fontSize: 9 }}>{roundLabel}</p>
          </div>

          {/* Outcome card */}
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
            padding: '32px 24px', border: `1px solid ${outcomeBorder}`, borderTop: `3px solid ${outcomeBorder}`,
            background: outcomeBg, borderRadius: 4,
          }}>
            {isWinner
              ? <Trophy size={48} style={{ color: outcomeColor }} />
              : <XCircle size={48} style={{ color: outcomeColor }} />
            }
            <p className="ar" style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, color: outcomeColor, margin: 0, textAlign: 'center' }}>
              {outcomeText}
            </p>
            {matchResult.hadTiebreaker && !matchResult.tieBreaker && (
              <p className="ar folio" style={{ color: 'var(--gold)', fontSize: 9 }}>تم البت بسؤال فاصل</p>
            )}
            {matchResult.tieBreaker === 'speed' && (
              <p className="ar folio" style={{ color: 'var(--ink-4)', fontSize: 9 }}>فاز بالسرعة</p>
            )}
            {matchResult.tieBreaker === 'ffa_rank' && (
              <p className="ar folio" style={{ color: 'var(--ink-4)', fontSize: 9 }}>فاز بترتيب مرحلة التصفيات</p>
            )}
            {matchResult.tieBreaker === 'random' && (
              <p className="ar folio" style={{ color: 'var(--ink-4)', fontSize: 9 }}>فاز بالقرعة</p>
            )}
          </div>

          {/* Next-round opponent (winner, non-final) */}
          {isWinner && !isFinal && match?.next_match_id && (
            <div style={{
              border: '1px solid var(--rule)', borderRadius: 4, padding: '14px 16px',
              background: 'var(--paper-2)', textAlign: 'center',
            }}>
              <p className="ar" style={{ fontFamily: 'var(--sans)', fontSize: 13, color: 'var(--ink-2)', margin: 0 }}>
                {nextOpponent
                  ? <>جولتك الجاية ضد: <span style={{ fontWeight: 700, color: 'var(--ink)' }}>{nextOpponent}</span></>
                  : 'في انتظار نتيجة الماتش التاني'}
              </p>
            </div>
          )}

          {/* Score comparison */}
          <div style={{ display: 'flex', alignItems: 'stretch', gap: 12 }}>
            <div style={{
              flex: 1, border: '1px solid var(--rule)', borderRadius: 4,
              padding: '16px 12px', textAlign: 'center', background: 'var(--paper-2)',
            }}>
              <div className="folio" style={{ color: 'var(--ink-4)', marginBottom: 8, fontSize: 9 }}>أنت</div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: 40, fontWeight: 700, color: 'var(--ink)' }}>
                {matchResult.myScore}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span className="folio" style={{ color: 'var(--ink-4)', fontSize: 9 }}>VS</span>
            </div>
            <div style={{
              flex: 1, border: '1px solid var(--rule)', borderRadius: 4,
              padding: '16px 12px', textAlign: 'center', background: 'var(--paper-2)',
            }}>
              <div className="ar folio" style={{ color: 'var(--ink-4)', marginBottom: 8, fontSize: 9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {matchResult.opponentName || 'خصمك'}
              </div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: 40, fontWeight: 700, color: 'var(--ink)' }}>
                {matchResult.opponentScore}
              </div>
            </div>
          </div>

          {/* Continue button */}
          <button
            onClick={() => navigate(`/tournament/${tournamentId}/wait`, { replace: true })}
            style={{
              width: '100%', padding: '14px 0',
              border: '1px solid var(--rule)', borderRadius: 4,
              background: 'var(--paper-2)', color: 'var(--ink-2)',
              fontFamily: 'var(--sans)', fontSize: 14, cursor: 'pointer',
              transition: 'all 150ms',
            }}
          >
            <span className="ar">متابعة ({autoNavSeconds}ث)</span>
          </button>
          <button
            onClick={() => navigate(`/tournament/${tournamentId}/wait`, { replace: true, state: { showBracket: true } })}
            style={{
              width: '100%', padding: '13px 0',
              background: 'transparent', color: 'var(--ink-3)',
              border: '1px solid var(--rule)', borderRadius: 4,
              fontFamily: 'var(--sans)', fontSize: 13, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            <Trophy size={14} style={{ color: 'var(--gold)' }} />
            <span className="ar">شاهد شجرة البطولة</span>
          </button>
        </div>
      </div>
    )
  }

  // ── Host spectator view ───────────────────────────────────────────────────
  // Only the tournament host (or the owner) may spectate — this route shows the
  // full live question, and every match in a round runs the same questions in
  // parallel. Anyone else who is not a player here is bounced to the wait room
  // instead of leaking the question text.
  if (!isPlayerInMatch && isHostOrOwner) {
    return (
      <HostSpectatorView
        tournamentId={tournamentId}
        duelId={duelId}
        match={match}
        tournament={tournament}
        onBack={() => navigate(`/tournament/${tournamentId}/bracket`, { replace: true })}
      />
    )
  }

  if (!isPlayerInMatch) {
    return <Navigate to={`/tournament/${tournamentId}/wait`} replace />
  }

  // ── Game (player view) ────────────────────────────────────────────────────
  const roundLabel = getRoundLabel(match?.round, tournament?.total_rounds)
  const badge = tournament ? `${tournament.title} — ${roundLabel}` : null

  return (
    <DuelGame
      duelPath={`tournament_duels/${tournamentId}`}
      questionDurationMs={tournament?.duel_question_duration || 30000}
      onFinished={handleFinished}
      duelIdOverride={duelId}
      isObserver={false}
      tournamentBadge={badge}
      vsIntro={vsIntro}
    />
  )
}
