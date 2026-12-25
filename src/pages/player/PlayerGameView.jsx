


import { roomService } from '../../services/gameService'
import { tournamentService } from '../../services/tournamentService'

import { authService } from '../../services/authService'
import { useGamePresence } from '../../hooks/useGamePresence'
import React, { useEffect, useState, useRef } from 'react'
import MathText from '../../components/common/MathText'
import { useParams, useNavigate } from 'react-router-dom'



import { useAuth } from '../../hooks/useAuth'
import { useServerClock } from '../../hooks/useServerClock'
import { Trophy, WifiOff, Download, Loader2, Edit2, Check, X } from 'lucide-react'
import confetti from 'canvas-confetti'
import QuestionImage from '../../components/QuestionImage'

import { arPoints } from '../../utils/arabicCount'

import { getDir } from '../../utils/rtlUtils'
import { sortPlayers } from '../../utils/gameRunner'
import { soundManager } from '../../utils/soundManager'

import useTitleAlert from '../../hooks/useTitleAlert'
import { track } from '../../lib/analytics.js'

// ── Full live leaderboard (bottom sheet, players see everyone's standings) ───
function FullLeaderboard({ players, myId, onClose, cutSize = null }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(26,26,26,0.55)' }} onClick={onClose} />
      <div style={{
        position: 'relative', background: 'var(--paper)', borderTop: '3px double var(--rule-strong)',
        maxHeight: '75svh', display: 'flex', flexDirection: 'column',
        animation: 'mr-slide-up 220ms var(--ease-out) both',
      }}>
        <style>{`@keyframes mr-slide-up { from{transform:translateY(100%);opacity:0} to{transform:translateY(0);opacity:1} }`}</style>

        <div style={{
          padding: '12px 20px', borderBottom: '2px solid var(--ink)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span className="folio" style={{ letterSpacing: '0.18em' }}>LIVE LEADERBOARD</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em' }}>✕ CLOSE</button>
        </div>

        <div style={{ overflowY: 'auto', padding: '6px 0' }}>
          {players.length === 0 && (
            <p className="ar" style={{ textAlign: 'center', padding: '24px', color: 'var(--ink-4)', fontSize: 13 }}>لا يوجد لاعبون بعد…</p>
          )}
          {players.map((p, i) => {
            const isMe = p.user_id === myId
            const rankColor = i === 0 ? 'var(--gold)' : i === 1 ? 'var(--ink-3)' : i === 2 ? 'var(--burgundy)' : 'var(--ink-4)'
            // The line every qualifier is actually playing against.
            const cutHere = cutSize && i + 1 === cutSize && players.length > cutSize
            return (
              <React.Fragment key={p.user_id}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 20px', borderBottom: '1px solid var(--rule)',
                background: isMe ? 'var(--paper-2)' : 'var(--paper)',
              }}>
                <span style={{
                  fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 700, color: rankColor, minWidth: 34,
                  display: 'flex', alignItems: 'center', gap: 4,
                }}>
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : ''}
                  #{i + 1}
                </span>
                {p.avatar_url ? (
                  <img src={p.avatar_url} alt="" style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--rule)' }} />
                ) : (
                  <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--paper-3)', border: '1px solid var(--rule)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--serif)', fontSize: 11, color: 'var(--ink)' }}>
                    {(p.nickname || '?')[0]}
                  </div>
                )}
                <span style={{
                  fontFamily: 'var(--serif)', fontSize: 14, fontWeight: isMe ? 700 : 500, color: 'var(--ink)',
                  flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                  {p.nickname}{isMe ? ' (أنت)' : ''}
                </span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 14, fontWeight: 700, color: 'var(--navy)' }}>{p.score}</span>
                <span className="folio" style={{ fontSize: 9, color: 'var(--ink-4)', minWidth: 40, textAlign: 'left' }}>{p.correct_count}✓</span>
              </div>
              {cutHere && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '4px 20px',
                  background: 'color-mix(in srgb, var(--gold) 10%, var(--paper))',
                  borderTop: '2px dashed var(--gold)', borderBottom: '2px dashed var(--gold)',
                }}>
                  <span className="folio" style={{ fontSize: 9, color: 'var(--gold)', letterSpacing: '0.18em' }}>
                    CUT LINE
                  </span>
                  <span className="ar" style={{ fontFamily: 'var(--sans)', fontSize: 11, fontWeight: 700, color: 'var(--gold)' }}>
                    خط التأهل — {cutSize} مقاعد
                  </span>
                </div>
              )}
              </React.Fragment>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── Cut-line status ──────────────────────────────────────────────────────────
// The qualifier is the tensest part of the whole event and a player used to
// play it blind: a live rank tells you where you are, not whether you are IN.
// This is the number they actually care about — the seat, and the gap to it.
// 6 نقاط, not 6 نقطة — Arabic counts 3-10 as a plural.
function CutStatus({ players, myId, cutSize }) {
  if (!cutSize || !myId) return null
  if (!players || players.length <= cutSize) return null

  const myIdx = players.findIndex(p => p.user_id === myId)
  if (myIdx < 0) return null

  const myRank   = myIdx + 1
  const myScore  = players[myIdx]?.score ?? 0
  const inCut    = myRank <= cutSize
  const lastIn   = players[cutSize - 1]
  const firstOut = players[cutSize]
  const margin   = inCut
    ? myScore - (firstOut?.score ?? 0)          // how much cushion I am sitting on
    : (lastIn?.score ?? 0) - myScore            // how far I am from the last seat

  const onTheBubble = inCut && margin <= 0
  const tone = !inCut ? 'var(--alert)' : onTheBubble ? 'var(--gold)' : 'var(--success)'
  const label = !inCut ? 'خارج التأهل' : onTheBubble ? 'على خط التأهل' : 'داخل التأهل'
  // Levelling with the last seat is not taking it — a tie goes to the fastest.
  // So the number shown is the one that actually overtakes them.
  const need = margin + 1
  const detail = !inCut
    ? (margin <= 0 ? 'فارق نقاط صفر — الأسرع هو اللي يتأهل' : `محتاج ${arPoints(need)} تخطف المقعد ${cutSize}`)
    : onTheBubble
      ? 'أي نقطة لأي حد بره تطلعك — اجمع'
      : `بفارق ${arPoints(margin)} عن أول واحد بره`

  return (
    <div dir="rtl" style={{
      width: '100%', maxWidth: 640,
      display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
      padding: '7px 12px', border: `1px solid ${tone}`, borderRight: `3px solid ${tone}`,
      background: `color-mix(in srgb, ${tone} 7%, var(--paper))`,
    }}>
      <span className="ar" style={{ fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 700, color: tone }}>
        {label}
      </span>
      <span style={{
        fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, color: tone,
        borderRight: `1px solid ${tone}`, paddingRight: 10,
      }}>
        #{myRank}<span style={{ fontSize: 9, opacity: 0.7 }}>/{players.length}</span>
      </span>
      <span className="ar" style={{ fontFamily: 'var(--sans)', fontSize: 11, color: 'var(--ink-3)', flex: 1, minWidth: 140 }}>
        {detail}
      </span>
      <span className="folio" style={{ fontSize: 9, color: 'var(--ink-4)' }}>
        {cutSize} SEATS
      </span>
    </div>
  )
}

// ── Mini leaderboard strip ────────────────────────────────────────────────────
function MiniLeaderboard({ top5, myId, myRank, myScore, myNickname }) {
  if (!top5 || top5.length === 0) return null
  const isMeInTop5 = top5.some(p => p.user_id === myId)

  return (
    <div style={{ width: '100%', maxWidth: 640, marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, overflowX: 'auto', paddingBottom: 2 }}>
        {top5.map(p => {
          const isMe = p.user_id === myId
          return (
            <div key={p.user_id} style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '3px 8px', flexShrink: 0,
              border: `1px solid ${isMe ? 'var(--ink)' : 'var(--rule)'}`,
              background: isMe ? 'var(--ink)' : 'var(--paper-2)',
            }}>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 9, color: isMe ? 'var(--paper-2)' : 'var(--ink-4)' }}>
                #{p.rank}
              </span>
              <span style={{ fontFamily: 'var(--sans)', fontSize: 11, fontWeight: 600, color: isMe ? 'var(--paper)' : 'var(--ink)', maxWidth: 64, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {p.nickname}
              </span>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 10, fontWeight: 700, color: isMe ? 'var(--paper)' : 'var(--ink)' }}>
                {p.score}
              </span>
            </div>
          )
        })}
        {!isMeInTop5 && myRank && (
          <>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--ink-4)' }}>···</span>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '3px 8px', flexShrink: 0,
              border: '1px solid var(--ink)', background: 'var(--ink)',
            }}>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--paper-2)' }}>#{myRank}</span>
              <span style={{ fontFamily: 'var(--sans)', fontSize: 11, fontWeight: 600, color: 'var(--paper)', maxWidth: 64, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {myNickname}
              </span>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 10, fontWeight: 700, color: 'var(--paper)' }}>{myScore}</span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ── Player-side countdown bar ─────────────────────────────────────────────────
function PlayerCountdown({ startedAt, duration, isPaused, pausedRemainingMs }) {
  const displayClock = useServerClock()
  const [currentRemaining, setCurrentRemaining] = useState(() => Math.max(0, duration - (Date.now() + displayClock.current - startedAt) / 1000))

  useEffect(() => {
    if (isPaused) return
    let interval = null
    const update = () => {
      const rem = Math.max(0, duration - (Date.now() + displayClock.current - startedAt) / 1000)
      setCurrentRemaining(rem)
      if (rem <= 0 && interval) {
        clearInterval(interval)
        interval = null
      }
    }
    update()
    interval = setInterval(update, 200)
    return () => { if (interval) clearInterval(interval) }
  }, [startedAt, duration, isPaused, displayClock.revision])

  const remaining = (isPaused && pausedRemainingMs !== undefined && pausedRemainingMs !== null)
    ? pausedRemainingMs / 1000
    : currentRemaining

  const pct     = Math.min(100, Math.max(0, (remaining / duration) * 100))
  const urgent  = remaining < duration * 0.25
  const expired = remaining === 0

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{
        height: 3, background: 'var(--rule)', position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', left: 0, top: 0, height: '100%',
          width: `${pct}%`,
          background: isPaused ? 'var(--gold)' : expired ? 'var(--rule)' : urgent ? 'var(--alert)' : 'var(--ink)',
          transition: 'width 200ms linear, background 300ms',
        }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4 }}>
        <span style={{
          fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700,
          color: isPaused ? 'var(--gold)' : expired ? 'var(--ink-4)' : urgent ? 'var(--alert)' : 'var(--ink)',
        }}>
          {isPaused ? `⏸ ${Math.ceil(remaining)}s (موقوف)` : expired ? 'Time up' : `${Math.ceil(remaining)}s`}
        </span>
      </div>
    </div>
  )
}


function questionFontSize(text = '') {
  const len = text.length
  if (len > 220) return 14
  if (len > 120) return 16
  return 18
}

export default function PlayerGameView() {
  const { roomId }   = useParams()
  const { session }  = useAuth()
  const navigate     = useNavigate()
  const clockOffset  = useServerClock()

  const [room, setRoom]               = useState(null)
  const [loadError, setLoadError]     = useState(null)
  const [player, setPlayer]           = useState(null)
  const [livePlayers, setLivePlayers] = useState([])
  const [selectedChoice, setSelectedChoice] = useState(null)
  const [answerError, setAnswerError]     = useState(null)
  const [answerLocked, setAnswerLocked]     = useState(false)
  const [revealedResult, setRevealedResult] = useState(null)
  const [hostOnline, setHostOnline]         = useState(true)
  const [showFullBoard, setShowFullBoard]   = useState(false)
  const [cutSize, setCutSize]               = useState(null)
  const [ffaVerdict, setFfaVerdict]         = useState(null)

  const [autoNavCountdown, setAutoNavCountdown] = useState(null)

  const [editingName, setEditingName]   = useState(false)
  const [nameInput, setNameInput]       = useState('')
  const [savingName, setSavingName]     = useState(false)

  const questionServerStartRef = useRef(null)
  const prevQuestionIndexRef   = useRef(null)
  const prevStatusRef          = useRef(null)

  const resetForNewQuestion = () => {
    setSelectedChoice(null)
    setAnswerError(null)
    setAnswerLocked(false)
    setRevealedResult(null)
    questionServerStartRef.current = Date.now() + clockOffset.current
  }

  useGamePresence(roomId, !!session && room?.status !== 'finished' && !loadError)



  useEffect(()=>{if(!session)return;return roomService.watch(roomId,data=>{if(!data)return;setLoadError(null);const uid=session.uid;if(prevQuestionIndexRef.current!==null&&data.current_question_index!==prevQuestionIndexRef.current)resetForNewQuestion();if(data.status==='finished'&&prevStatusRef.current!=='finished'){if(data.tournament_id)setAutoNavCountdown(12);else confetti({particleCount:200,spread:120,origin:{y:0.5}})}prevQuestionIndexRef.current=data.current_question_index;prevStatusRef.current=data.status;setRoom(data);setPlayer(data.players?.[uid]||null);setLivePlayers(Object.values(data.players||{}));setHostOnline(data.presence?.host?.online!==false);const answer=data.answers?.[data.current_question_index]?.[uid];if(answer){setSelectedChoice(answer.selected_choice);setAnswerLocked(true)}if(data.status==='revealing'){if(answer)setRevealedResult({...answer,winners:data.reveal_data?.winners||[],winner_nickname:data.reveal_data?.winner_nickname});else setRevealedResult({didNotAnswer:true,winners:data.reveal_data?.winners||[]})}},error=>setLoadError(error.message))},[roomId,session])

  // How many seats this qualifier is actually handing out. One read, once: the
  // number is fixed at launch (actual_top_cut shrinks to the turnout, never grows).
  useEffect(()=>{if(!room?.tournament_id)return;let active=true;tournamentService.get(room.tournament_id).then(data=>{if(active)setCutSize(data.tournament.actual_top_cut||data.tournament.top_cut||null)}).catch(()=>{});return()=>{active=false}},[room?.tournament_id])

  // The qualifier's verdict for me, as the server wrote it (rank + advanced).
  // The live board can order a tie differently from the server's tiebreak, so
  // the "you're through / you're out" line only trusts ffa_results.
  useEffect(()=>{if(!room?.tournament_id||room.status!=='finished'||!session)return;return tournamentService.watch(room.tournament_id,data=>{const verdict=data.ffa_results?.find(r=>r.uid===session.uid);if(verdict)setFfaVerdict({advanced:verdict.advanced!==false,rank:verdict.rank??null})})},[room?.tournament_id,room?.status,session])



  // ── LIVE leaderboard: subscribe to all players so the standings update the
  //    moment scores change (host's page does the same). top5 + my rank are
  //    derived here — no stale reveal-only snapshot.




  // Same problem as a knockout match: the host starts the qualifier on their
  // clock, and a player waiting on another tab has no idea it began.
  useTitleAlert(
    room?.status === 'playing' || room?.status === 'revealing',
    '⚡ التصفيات بدأت!',
  )

  // ── Sound: reveal result (correct/wrong) + FFA finished (phase transition) ──
  useEffect(() => {
    if (!revealedResult) return
    if (revealedResult.didNotAnswer) { soundManager.playWrong(); return }
    if (revealedResult.is_correct) soundManager.playCorrect()
    else soundManager.playWrong()
  }, [revealedResult])

  useEffect(() => {
    if (room?.status === 'finished' && room?.tournament_id) {
      soundManager.playStageStart()
    }
  }, [room?.status, room?.tournament_id])

  useEffect(() => {
    if (autoNavCountdown === null || !room?.tournament_id) return
    if (autoNavCountdown <= 0) {
      navigate(`/tournament/${room.tournament_id}/wait`, { replace: true })
      return
    }
    const t = setTimeout(() => setAutoNavCountdown(c => c - 1), 1000)
    return () => clearTimeout(t)
  }, [autoNavCountdown, room?.tournament_id, navigate])





  const handleChoiceClick=async choice=>{if(answerLocked||!room||!session||room.is_paused)return;setSelectedChoice(choice);setAnswerLocked(true);setAnswerError(null);try{await roomService.answer(roomId,room,choice);track('answer_result',{ok:true})}catch(error){setAnswerLocked(false);setSelectedChoice(null);setAnswerError(error.message);track('answer_result',{ok:false,status:Number(error?.status)||0})}}

  const saveNickname=async()=>{const name=nameInput.trim();if(!name)return;setSavingName(true);try{await authService.updateProfile({display_name:name});setEditingName(false)}catch(error){alert(error.message)}finally{setSavingName(false)}}

  const [downloadingLogs, setDownloadingLogs] = useState(false)

  const downloadLogs=async()=>{setDownloadingLogs(true);try{const data=await roomService.get(roomId);const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`my-game-${roomId}.json`;a.click();URL.revokeObjectURL(url)}finally{setDownloadingLogs(false)}}

  const nextQImg = room?.questions?.questions?.[room?.current_question_index + 1]?.image_url
  useEffect(() => {
    if (!nextQImg) return
    const img = new Image(); img.src = nextQImg
  }, [nextQImg])

  if (loadError) return <div className="paper-grain ar" dir="rtl" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24 }}>
    <p role="alert">{loadError}</p>
    <button onClick={() => navigate('/player/dashboard')} style={{ padding: '12px 24px', background: 'var(--ink)', color: 'var(--paper)', border: '1px solid var(--ink)', cursor: 'pointer' }}>الرجوع للصفحة الرئيسية</button>
  </div>
  if (!room || !player) return (
    <div style={{ height: '100svh', background: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <svg width="40" height="40" viewBox="0 0 100 100" fill="none" style={{ animation: 'mr-spin-slow 10s linear infinite' }}>
          <circle cx="50" cy="50" r="46" stroke="var(--rule)" strokeWidth="1" />
          <circle cx="50" cy="50" r="36" stroke="var(--ink)" strokeWidth="1.5" />
          <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
            fontFamily="Fraunces, Georgia, serif" fontSize="22" fontWeight="500" fill="var(--ink)">MR</text>
        </svg>
        <style>{`@keyframes mr-spin-slow { to { transform: rotate(360deg); } }`}</style>
        <span className="folio">Joining game…</span>
      </div>
    </div>
  )

  const currentQ = room.questions?.questions?.[room.current_question_index]
  const myId     = session?.uid

  // Live standings (same comparator as gameRunner: score ↓, correct ↓, speed ↑)
  const sortedPlayers = sortPlayers(
    livePlayers.map(p => ({
      user_id: p.user_id,
      nickname: p.nickname || 'لاعب',
      avatar_url: p.avatar_url,
      score: p.score ?? 0,
      correct_count: p.correct_count ?? 0,
      total_reaction_ms: p.total_reaction_ms ?? 0,
    }))
  )
  const liveTop5 = sortedPlayers.slice(0, 5).map((p, i) => ({ ...p, rank: i + 1 }))
  const liveMyRank = myId ? (sortedPlayers.findIndex(p => p.user_id === myId) + 1) || null : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100svh', background: 'var(--paper)', overflow: 'hidden' }}>

      {/* ── Full leaderboard modal ───────────────────────────────────── */}
      {showFullBoard && (
        <FullLeaderboard players={sortedPlayers} myId={myId} cutSize={cutSize} onClose={() => setShowFullBoard(false)} />
      )}

      {/* ── Host offline banner ───────────────────────────────────────── */}
      {!hostOnline && room?.status !== 'finished' && !room?.config?.unattended_mode && (
        <div style={{
          background: 'rgba(180,48,57,0.08)', borderBottom: '1px solid var(--alert)',
          padding: '8px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          flexShrink: 0,
        }}>
          <WifiOff size={13} style={{ color: 'var(--alert)' }} />
          <span className="ar" style={{ fontSize: 13, color: 'var(--alert)', fontWeight: 600 }}>الهوست خرج — في انتظار عودته...</span>
        </div>
      )}

      {/* ── Top bar ───────────────────────────────────────────────────── */}
      <div style={{
        borderBottom: '2px solid var(--ink)', padding: '10px 16px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0,
        background: 'var(--paper)',
      }}>
        {/* Avatar + name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, marginRight: 12 }}>
          {player.avatar_url && (
            <div style={{ width: 32, height: 32, borderRadius: '50%', border: '2px solid var(--ink)', overflow: 'hidden', flexShrink: 0 }}>
              <img src={player.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          )}
          {editingName ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
              <input
                autoFocus
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveNickname(); if (e.key === 'Escape') setEditingName(false) }}
                maxLength={30}
                style={{
                  flex: 1, minWidth: 0, background: 'var(--paper-2)',
                  border: '1px solid var(--ink)', padding: '4px 8px',
                  fontFamily: 'var(--serif)', fontSize: 14, color: 'var(--ink)', outline: 'none',
                }}
              />
              <button onClick={saveNickname} disabled={savingName} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink)', padding: 4 }}>
                {savingName ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Check size={13} />}
              </button>
              <button onClick={() => setEditingName(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', padding: 4 }}>
                <X size={13} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <span style={{ fontFamily: 'var(--serif)', fontSize: 15, fontWeight: 500, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {player.nickname}
              </span>
              {room?.status === 'lobby' && (
                <button
                  onClick={() => { setNameInput(player.nickname); setEditingName(true) }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-4)', padding: 2 }}
                >
                  <Edit2 size={11} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Score */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          border: '1px solid var(--rule)', padding: '5px 12px', flexShrink: 0,
        }}>
          <Trophy size={13} style={{ color: 'var(--gold)' }} />
          <span style={{ fontFamily: 'var(--mono)', fontSize: 16, fontWeight: 700, color: 'var(--ink)' }}>
            {player.score} <span style={{ fontSize: 10, fontWeight: 400, color: 'var(--ink-4)' }}>PTS</span>
          </span>
        </div>
      </div>

      {/* ── Main area ─────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', overflowY: 'auto', padding: '16px', paddingBottom: 24 }}>

        {/* ────────── LOBBY ────────────────────────────────────────────── */}
        {room.status === 'lobby' && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
            <div style={{ textAlign: 'center', maxWidth: 340 }}>
              <div style={{ position: 'relative', width: 72, height: 72, margin: '0 auto 24px' }}>
                <svg width="72" height="72" viewBox="0 0 100 100" fill="none"
                  style={{ animation: 'mr-spin-slow 10s linear infinite' }}>
                  <circle cx="50" cy="50" r="46" stroke="var(--rule)" strokeWidth="1" />
                  <circle cx="50" cy="50" r="36" stroke="var(--ink)" strokeWidth="1.5" />
                  <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
                    fontFamily="Fraunces, Georgia, serif" fontSize="22" fontWeight="500" fill="var(--ink)">MR</text>
                </svg>
                <div style={{ position: 'absolute', inset: -8, border: '1px solid var(--rule)', borderRadius: '50%', animation: 'mr-ring-pulse 2.6s ease-in-out infinite' }} />
                <style>{`
                  @keyframes mr-spin-slow  { to { transform: rotate(360deg); } }
                  @keyframes mr-ring-pulse { 0%,100%{transform:scale(1);opacity:0.6} 50%{transform:scale(1.1);opacity:0.15} }
                `}</style>
              </div>
              <p className="folio" style={{ marginBottom: 10, letterSpacing: '0.25em' }}>YOU'RE IN</p>
              <h2 style={{ fontFamily: 'var(--serif)', fontSize: 28, fontWeight: 400, color: 'var(--ink)', margin: '0 0 8px', lineHeight: 1.1 }}>
                Waiting for<br /><em style={{ fontWeight: 300, color: 'var(--burgundy)' }}>{room.title}</em>
              </h2>
            </div>
          </div>
        )}

        {/* ────────── PLAYING ──────────────────────────────────────────── */}
        {room.status === 'playing' && currentQ && (
          <div style={{ width: '100%', maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 12 }}>

            {player?.joined_at_question_index > 0 && (
              <div style={{ border: '1px solid var(--gold)', background: 'rgba(176,137,68,0.06)', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--gold)' }}>!</span>
                <span className="ar" style={{ fontSize: 12, color: 'var(--gold)' }}>دخلت من سؤال {player.joined_at_question_index + 1} — الأسئلة السابقة محسوبة صفر.</span>
              </div>
            )}

            <MiniLeaderboard top5={liveTop5} myId={myId} myRank={liveMyRank ?? player?.rank} myScore={player?.score} myNickname={player?.nickname} />

            <CutStatus players={sortedPlayers} myId={myId} cutSize={cutSize} />

            {/* Full leaderboard toggle */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                onClick={() => setShowFullBoard(true)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '7px 14px', border: '1px solid var(--rule)', background: 'var(--paper-2)',
                  fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 600, color: 'var(--ink)',
                  cursor: 'pointer', transition: 'all 150ms',
                }}
              >
                <Trophy size={13} style={{ color: 'var(--gold)' }} />
                <span className="ar">الترتيب الكامل ({sortedPlayers.length})</span>
              </button>
            </div>

            {/* Question card */}
            <div dir={getDir(currentQ.question, room.force_rtl)} style={{
              border: '1px solid var(--rule)', borderBottomWidth: 2, borderBottomColor: 'var(--ink)',
              padding: '16px', background: 'var(--paper)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span className="folio" style={{ letterSpacing: '0.2em', color: 'var(--burgundy)' }}>
                  Q {room.current_question_index + 1} / {room.questions.questions.length}
                </span>
              </div>
              <p style={{ fontFamily: 'var(--serif)', fontSize: questionFontSize(currentQ.question), fontWeight: 500, color: 'var(--ink)', lineHeight: 1.55, margin: 0 }}>
                <MathText text={currentQ.question} dir={getDir(currentQ.question, room.force_rtl)} />
              </p>
              {currentQ.image_url && (
                <QuestionImage src={currentQ.image_url} style={{ width: '100%', maxHeight: 160, objectFit: 'contain', marginTop: 12, border: '1px solid var(--rule)' }} />
              )}
              {room.countdown_started_at && (
                <PlayerCountdown
                  startedAt={room.countdown_started_at}
                  duration={room.countdown_duration}
                  isPaused={room.is_paused}
                  pausedRemainingMs={room.paused_remaining_ms}
                />
              )}
            </div>

            {room.is_paused && (
              <div style={{
                background: 'rgba(176,137,68,0.15)', border: '1px solid var(--gold)',
                borderRadius: 4, padding: '10px 14px', marginBottom: 12, textAlign: 'center',
              }}>
                <span className="ar" style={{ color: 'var(--gold)', fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <span>⏸</span> المسابقة موقوفة مؤقتاً من قِبل المضيف — الوقت متوقف تماماً
                </span>
              </div>
            )}

            {answerError && (
              <div role="alert" className="ar" dir="rtl" style={{
                border: '1px solid var(--alert)', background: 'rgba(180,48,57,0.08)',
                color: 'var(--alert)', padding: '10px 14px', marginBottom: 12,
                fontSize: 13, fontWeight: 600, textAlign: 'center',
              }}>
                {answerError}
              </div>
            )}

            {/* Choices */}
            {!answerLocked ? (
              <div dir={getDir(currentQ.question, room.force_rtl)} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {currentQ.choices.map((choice, idx) => (
                  <button key={idx} onClick={() => handleChoiceClick(idx)} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '12px 14px',
                    background: 'var(--paper)', color: 'var(--ink)',
                    border: '1px solid var(--rule)', borderBottomWidth: 2, borderBottomColor: 'var(--ink)',
                    cursor: 'pointer', textAlign: 'left',
                    transition: 'background 80ms',
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--paper-2)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'var(--paper)'}
                  >
                    <span style={{
                      width: 26, height: 26, flexShrink: 0,
                      border: '1px solid var(--rule)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'var(--mono)', fontSize: 10, fontWeight: 700, color: 'var(--ink-3)',
                    }}>
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span style={{ fontFamily: 'var(--serif)', fontSize: 14, fontWeight: 500, color: 'var(--ink)', lineHeight: 1.4 }}>
                      <MathText text={choice} dir={getDir(choice, room.force_rtl)} />
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div dir={getDir(currentQ.question, room.force_rtl)} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {currentQ.choices.map((choice, idx) => {
                  const isPicked = idx === selectedChoice
                  return (
                    <div key={idx} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '12px 14px',
                      background: isPicked ? 'var(--ink)' : 'var(--paper)',
                      border: `1px solid ${isPicked ? 'var(--ink)' : 'var(--rule)'}`,
                      opacity: isPicked ? 1 : 0.35,
                    }}>
                      <span style={{
                        width: 26, height: 26, flexShrink: 0,
                        border: `1px solid ${isPicked ? 'var(--paper-2)' : 'var(--rule)'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontFamily: 'var(--mono)', fontSize: 10, fontWeight: 700,
                        color: isPicked ? 'var(--paper)' : 'var(--ink-3)',
                      }}>
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span style={{ fontFamily: 'var(--serif)', fontSize: 14, fontWeight: 500, color: isPicked ? 'var(--paper)' : 'var(--ink)', lineHeight: 1.4 }}>
                        <MathText text={choice} dir={getDir(choice, room.force_rtl)} />
                      </span>
                    </div>
                  )
                })}
              </div>
            )}

            {answerLocked && !revealedResult && (
              <div style={{ textAlign: 'center', padding: '8px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--burgundy)', animation: 'mr-dot-pulse 1.6s ease-in-out infinite' }} />
                <span className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>في انتظار الكشف…</span>
                <style>{`@keyframes mr-dot-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.3;transform:scale(0.6)} }`}</style>
              </div>
            )}
          </div>
        )}

        {/* ────────── REVEALING ────────────────────────────────────────── */}
        {room.status === 'revealing' && currentQ && (
          <div style={{ width: '100%', maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 12 }}>

            <MiniLeaderboard top5={liveTop5} myId={myId} myRank={liveMyRank ?? player?.rank} myScore={player?.score} myNickname={player?.nickname} />

            <CutStatus players={sortedPlayers} myId={myId} cutSize={cutSize} />

            {/* Full leaderboard toggle */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                onClick={() => setShowFullBoard(true)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '7px 14px', border: '1px solid var(--rule)', background: 'var(--paper-2)',
                  fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 600, color: 'var(--ink)',
                  cursor: 'pointer', transition: 'all 150ms',
                }}
              >
                <Trophy size={13} style={{ color: 'var(--gold)' }} />
                <span className="ar">الترتيب الكامل ({sortedPlayers.length})</span>
              </button>
            </div>

            {/* Question (dimmed) */}
            <div dir={getDir(currentQ.question, room.force_rtl)} style={{
              border: '1px solid var(--rule)', padding: '12px 16px',
              background: 'var(--paper-2)',
            }}>
              <p style={{ fontFamily: 'var(--serif)', fontSize: questionFontSize(currentQ.question), color: 'var(--ink-3)', margin: 0, lineHeight: 1.5 }}>
                <MathText text={currentQ.question} dir={getDir(currentQ.question, room.force_rtl)} />
              </p>
              {currentQ.image_url && (
                <QuestionImage src={currentQ.image_url} style={{ width: '100%', maxHeight: 120, objectFit: 'contain', marginTop: 10, border: '1px solid var(--rule)' }} />
              )}
            </div>

            {/* Revealed choices */}
            <div dir={getDir(currentQ.question, room.force_rtl)} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {currentQ.choices.map((choice, idx) => {
                const revealedAnswer = room.revealed_answers?.[room.current_question_index]
                const isCorrect = choice === revealedAnswer
                const isPicked  = idx === selectedChoice
                return (
                  <div key={idx} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '12px 14px',
                    border: isCorrect
                      ? '2px solid #22c55e'
                      : isPicked
                        ? `2px solid var(--alert)`
                        : '1px solid var(--rule)',
                    background: isCorrect
                      ? 'rgba(34,197,94,0.07)'
                      : isPicked
                        ? 'rgba(180,48,57,0.07)'
                        : 'var(--paper)',
                    opacity: (!isCorrect && !isPicked) ? 0.3 : 1,
                  }}>
                    <span style={{
                      width: 26, height: 26, flexShrink: 0,
                      background: isCorrect ? '#22c55e' : isPicked ? 'var(--alert)' : 'transparent',
                      border: `1px solid ${isCorrect ? '#22c55e' : isPicked ? 'var(--alert)' : 'var(--rule)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'var(--mono)', fontSize: 10, fontWeight: 700,
                      color: (isCorrect || isPicked) ? 'var(--paper)' : 'var(--ink-3)',
                    }}>
                      {isCorrect ? '✓' : isPicked ? '✗' : String.fromCharCode(65 + idx)}
                    </span>
                    <span style={{ fontFamily: 'var(--serif)', fontSize: 14, fontWeight: 500, color: 'var(--ink)', lineHeight: 1.4 }}>
                      <MathText text={choice} dir={getDir(choice, room.force_rtl)} />
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Result card */}
            {revealedResult ? (
              <div style={{
                border: revealedResult.didNotAnswer
                  ? '1px solid var(--rule)'
                  : revealedResult.is_correct
                    ? '1px solid #22c55e'
                    : '1px solid var(--alert)',
                background: revealedResult.didNotAnswer
                  ? 'var(--paper-2)'
                  : revealedResult.is_correct
                    ? 'rgba(34,197,94,0.07)'
                    : 'rgba(180,48,57,0.07)',
                padding: '16px', textAlign: 'center',
              }}>
                {revealedResult.didNotAnswer ? (
                  <p className="ar" style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink-3)', margin: 0 }}>انتهى الوقت!</p>
                ) : revealedResult.is_correct ? (
                  <>
                    <p style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 400, color: '#22c55e', margin: '0 0 4px' }}>Correct!</p>
                    {revealedResult.points_earned > 0 ? (
                      <p className="ar" style={{ fontSize: 13, color: '#22c55e', margin: 0 }}>عاش يا بطل، أخدت {revealedResult.points_earned} نقطة</p>
                    ) : (
                      <p className="ar" style={{ fontSize: 12, color: 'var(--ink-3)', margin: 0 }}>إجابة صحيحة! لكن لم يحالفك الحظ في النقاط.</p>
                    )}
                  </>
                ) : (
                  <>
                    <p style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 400, color: 'var(--alert)', margin: '0 0 4px' }}>Wrong.</p>
                    <p className="ar" style={{ fontSize: 13, color: 'var(--alert)', margin: 0 }}>غلط! معلش، ركز في اللى جاي</p>
                  </>
                )}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '12px 0' }}>
                <Loader2 size={18} style={{ color: 'var(--ink-3)', animation: 'spin 1s linear infinite', margin: '0 auto 6px' }} />
                <p style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)', margin: 0 }}>جاري التحميل…</p>
              </div>
            )}

            {/* Honor Roll */}
            {revealedResult?.winners?.length > 0 && (
              <div style={{ border: '1px solid var(--rule)' }}>
                <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--rule)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="folio" style={{ letterSpacing: '0.18em' }}>QUESTION HONOR ROLL</span>
                </div>
                <div style={{ maxHeight: 180, overflowY: 'auto' }}>
                  {revealedResult.winners.map(w => {
                    const isMe = w.user_id === myId
                    return (
                      <div key={w.user_id} style={{
                        padding: '9px 14px', borderBottom: '1px solid var(--rule)',
                        display: 'flex', alignItems: 'center', gap: 10,
                        background: isMe ? 'var(--paper-2)' : 'var(--paper)',
                      }}>
                        <div style={{
                          width: 22, height: 22, flexShrink: 0,
                          background: w.rank === 1 ? 'var(--gold)' : w.rank === 2 ? 'var(--ink-3)' : 'var(--rule)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontFamily: 'var(--mono)', fontSize: 10, fontWeight: 700,
                          color: w.rank <= 2 ? 'var(--paper)' : 'var(--ink)',
                        }}>
                          {w.rank}
                        </div>
                        <span style={{ fontFamily: 'var(--serif)', fontSize: 13, color: 'var(--ink)', flex: 1 }}>
                          {isMe ? 'أنا' : w.nickname}
                        </span>
                        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)', marginLeft: 'auto' }}>{w.time_ms}ms</span>
                        <span style={{
                          fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700,
                          color: isMe ? 'var(--burgundy)' : 'var(--ink)', marginLeft: 6,
                        }}>+{w.points}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {revealedResult && (
              <p className="ar" style={{ textAlign: 'center', fontSize: 11, color: 'var(--ink-4)' }}>في انتظار الهوست…</p>
            )}
          </div>
        )}

        {/* ────────── FINISHED ─────────────────────────────────────────── */}
        {room.status === 'finished' && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
            <div style={{ textAlign: 'center', maxWidth: 360, width: '100%' }}>
              <p className="folio" style={{ marginBottom: 16, letterSpacing: '0.3em' }}>GAME FINISHED</p>
              <h1 style={{
                fontFamily: 'var(--serif)', fontSize: 'clamp(40px, 10vw, 64px)',
                fontWeight: 400, lineHeight: 1.0, letterSpacing: '-0.025em',
                color: 'var(--ink)', margin: '0 0 8px',
              }}>
                انتهت!
              </h1>
              <p style={{ fontFamily: 'var(--mono)', fontSize: 48, fontWeight: 700, color: 'var(--ink)', margin: '0 0 24px' }}>
                {player.score}
                <span style={{ fontSize: 14, fontWeight: 400, color: 'var(--ink-4)', marginLeft: 4 }}>pts</span>
              </p>

              {room.tournament_id && (
                <div className="ar" dir="rtl" style={{
                  margin: '0 0 20px', padding: '12px 16px',
                  border: `1px solid ${!ffaVerdict ? 'var(--rule)' : ffaVerdict.advanced ? 'var(--success)' : 'var(--alert)'}`,
                  background: !ffaVerdict ? 'transparent'
                    : ffaVerdict.advanced ? 'color-mix(in srgb, var(--success) 8%, var(--paper))'
                    : 'rgba(180,48,57,0.06)',
                  fontFamily: 'var(--arabic)', fontSize: 15, fontWeight: 700,
                  color: !ffaVerdict ? 'var(--ink-3)' : ffaVerdict.advanced ? 'var(--success)' : 'var(--alert)',
                }}>
                  {!ffaVerdict
                    ? 'بنحسب المتأهلين…'
                    : ffaVerdict.advanced
                      ? `✓ اتأهلت للأدوار الإقصائية${ffaVerdict.rank ? ` — المقعد ${ffaVerdict.rank}` : ''}`
                      : `مش ضمن المتأهلين المرة دي${ffaVerdict.rank ? ` — المركز ${ffaVerdict.rank}` : ''}`}
                </div>
              )}

              {/* Full final standings (everyone, not just top 5) */}
              {sortedPlayers.length > 0 && (
                <div style={{ border: '1px solid var(--rule)', marginBottom: 24 }}>
                  <div style={{
                    padding: '8px 14px', borderBottom: '2px solid var(--ink)',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  }}>
                    <span className="folio" style={{ letterSpacing: '0.18em' }}>FINAL STANDINGS</span>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' }}>{sortedPlayers.length} لاعب</span>
                  </div>
                  {sortedPlayers.map((p, i) => (
                    <div key={p.user_id} style={{
                      padding: '9px 14px', borderBottom: '1px solid var(--rule)',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      background: p.user_id === myId ? 'var(--paper-2)' : 'var(--paper)',
                    }}>
                      <span style={{
                        fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700,
                        color: i === 0 ? 'var(--gold)' : i === 1 ? 'var(--ink-3)' : i === 2 ? 'var(--burgundy)' : 'var(--ink-4)',
                        minWidth: 44,
                      }}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : ''} #{i + 1}
                      </span>
                      <span style={{
                        fontFamily: 'var(--serif)', fontSize: 14, color: 'var(--ink)',
                        flex: 1, textAlign: 'left', marginLeft: 8, fontWeight: p.user_id === myId ? 700 : 500,
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}>
                        {p.nickname}{p.user_id === myId ? ' (أنت)' : ''}
                      </span>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}>{p.score}</span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {room.tournament_id && (
                  <div>
                    <button
                      onClick={() => navigate(`/tournament/${room.tournament_id}/wait`, { replace: true })}
                      style={{
                        width: '100%', padding: '13px 20px',
                        background: 'var(--ink)', color: 'var(--paper)',
                        border: '1px solid var(--ink)', fontFamily: 'var(--arabic)', fontSize: 14, fontWeight: 600, cursor: 'pointer',
                      }}
                    >
                      متابعة البطولة{autoNavCountdown !== null ? ` (${autoNavCountdown}ث)` : ''}
                    </button>
                    {autoNavCountdown !== null && (
                      <p className="ar" style={{ fontSize: 11, color: 'var(--ink-4)', marginTop: 4 }}>سيتم الانتقال تلقائياً…</p>
                    )}
                  </div>
                )}
                <button
                  onClick={downloadLogs}
                  disabled={downloadingLogs}
                  style={{
                    width: '100%', padding: '11px 20px',
                    background: 'var(--paper-2)', color: 'var(--ink)',
                    border: '1px solid var(--rule)',
                    fontFamily: 'var(--sans)', fontSize: 13, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    opacity: downloadingLogs ? 0.5 : 1,
                  }}
                >
                  {downloadingLogs
                    ? <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> جاري التحميل...</>
                    : <><Download size={13} /> تحميل اللوجز</>}
                </button>
                {!room.tournament_id && (
                  <button
                    onClick={() => navigate('/')}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
                      textTransform: 'uppercase', color: 'var(--ink-4)', padding: '8px 0',
                    }}
                  >
                    الرئيسية →
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
