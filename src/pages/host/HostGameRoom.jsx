import { useServerClock } from '../../hooks/useServerClock'
import { useGamePresence } from '../../hooks/useGamePresence'




import { roomService } from '../../services/gameService'
import { tournamentService } from '../../services/tournamentService'
import { profileRepository } from '../../repositories/profileRepository'


import { useEffect, useState, useRef, useCallback } from 'react'
import MathText from '../../components/common/MathText'
import { getDir } from '../../utils/rtlUtils'
import { useParams, useNavigate } from 'react-router-dom'



import { sortPlayers } from '../../utils/gameRunner'

import { useAuth } from '../../hooks/useAuth'
import {
  Play, Pause, UserCheck, XCircle, CheckCircle, SkipForward, Trophy,
  Eye, Timer, Loader2, WifiOff, StopCircle, Shuffle, Star, Zap, Settings, Layers, Shield,
  X, Phone, Mail, User, Moon
} from 'lucide-react'
import confetti from 'canvas-confetti'
import QuestionImage from '../../components/QuestionImage'

import HostGameReport from '../../components/HostGameReport'
import ActivityLogViewer from '../../components/ActivityLogViewer'

// ── Countdown bar ──────────────────────────────────────────────────────────────
function CountdownBar({ startedAt, duration, isPaused, pausedRemainingMs }) {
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
  const barColor = isPaused ? 'var(--gold)' : expired ? 'var(--rule)' : urgent ? 'var(--alert)' : 'var(--ink)'

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
      border: `1px solid ${isPaused ? 'var(--gold)' : expired ? 'var(--rule)' : urgent ? 'var(--alert)' : 'var(--rule-strong)'}`,
      borderBottomWidth: expired ? 1 : 2, background: isPaused ? 'rgba(176,137,68,0.08)' : 'var(--paper-2)',
    }}>
      <Timer size={14} style={{ color: isPaused ? 'var(--gold)' : expired ? 'var(--ink-4)' : urgent ? 'var(--alert)' : 'var(--ink)', flexShrink: 0 }} />
      <div style={{ flex: 1, height: 2, background: 'var(--rule)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, width: `${pct}%`, background: barColor, transition: 'width 200ms linear' }} />
      </div>
      <span style={{
        fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 16,
        color: isPaused ? 'var(--gold)' : expired ? 'var(--ink-4)' : urgent ? 'var(--alert)' : 'var(--ink)',
        width: isPaused ? 75 : 52, textAlign: 'right',
      }}>
        {isPaused ? `⏸ ${Math.ceil(remaining)}s` : expired ? 'Done' : `${Math.ceil(remaining)}s`}
      </span>
    </div>
  )
}




function ConfigToggle({ value, onToggle, color = 'var(--ink)' }) {
  return (
    <button onClick={onToggle} style={{
      position: 'relative', width: 42, height: 22, borderRadius: 11, flexShrink: 0,
      background: value ? color : 'var(--rule)', border: 'none', cursor: 'pointer',
      transition: 'background 200ms',
    }}>
      <span style={{
        position: 'absolute', top: 2, left: value ? 22 : 2, width: 18, height: 18,
        borderRadius: '50%', background: 'var(--paper)', transition: 'left 200ms',
      }} />
    </button>
  )
}

function ConfigRow({ icon, label, desc, control }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--rule)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1, minWidth: 0 }}>
        <div style={{ marginTop: 1, flexShrink: 0, color: 'var(--ink-3)' }}>{icon}</div>
        <div>
          <p className="ar" style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', marginBottom: desc ? 2 : 0 }}>{label}</p>
          {desc && <p className="ar" style={{ fontSize: 11, color: 'var(--ink-4)' }}>{desc}</p>}
        </div>
      </div>
      {control}
    </div>
  )
}

// ── Config panel ──────────────────────────────────────────────────────────────
function GameConfigPanel({ config, onChange }) {
  const apply = (key, val) => onChange({ ...config, [key]: val })

  return (
    <div style={{ border: '1px solid var(--rule)', borderBottomWidth: 2, background: 'var(--paper)' }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--rule)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <Settings size={13} style={{ color: 'var(--ink-3)' }} />
        <p style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-2)' }}>
          GAME CONFIG
        </p>
      </div>
      <div style={{ padding: '0 16px 4px' }}>

        <ConfigRow icon={<UserCheck size={14} />} label="قبول تلقائي للاعبين" desc="قبول طلبات الانضمام فوراً دون تدخل يدوي"
          control={<ConfigToggle value={config.auto_accept} onToggle={() => apply('auto_accept', !config.auto_accept)} color="var(--success)" />}
        />

        {/* Timer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--rule)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Timer size={14} style={{ color: 'var(--ink-3)' }} />
            <p className="ar" style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>وقت العد التنازلي</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input type="number" min={5} max={300} value={config.timer_seconds}
              onChange={e => apply('timer_seconds', Math.max(5, Number(e.target.value)))}
              style={{
                width: 56, border: '1px solid var(--rule)', borderBottomWidth: 2,
                background: 'var(--paper-2)', color: 'var(--ink)',
                fontFamily: 'var(--mono)', fontSize: 13, padding: '4px 8px',
                textAlign: 'center', outline: 'none',
              }}
            />
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' }}>ث</span>
          </div>
        </div>

        <ConfigRow icon={<Zap size={14} />} label="وضع تلقائي" desc={null}
          control={<ConfigToggle value={config.auto_mode} onToggle={() => apply('auto_mode', !config.auto_mode)} color="var(--gold)" />}
        />

        {config.auto_mode && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '8px 0 12px 24px', borderBottom: '1px solid var(--rule)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Timer size={12} style={{ color: 'var(--ink-4)' }} />
              <p className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>تايمر إجباري (ثانية)</p>
            </div>
            <input type="number" min={5} max={600} value={config.auto_timer}
              onChange={e => apply('auto_timer', Math.max(5, Number(e.target.value)))}
              style={{
                width: 56, border: '1px solid var(--rule)', borderBottomWidth: 2,
                background: 'var(--paper-2)', color: 'var(--ink)',
                fontFamily: 'var(--mono)', fontSize: 12, padding: '4px 8px',
                textAlign: 'center', outline: 'none',
              }}
            />
          </div>
        )}

        <ConfigRow icon={<Moon size={14} />} label="وضع غير مُراقَب" desc="ابدأ الجيم وسيبه يشتغل لوحده"
          control={<ConfigToggle value={config.unattended_mode} onToggle={() => {
            const next = !config.unattended_mode
            if (next) { onChange({ ...config, unattended_mode: true, auto_accept: true, auto_mode: true }) }
            else { onChange({ ...config, unattended_mode: false }) }
          }} color="var(--burgundy)" />}
        />

        <ConfigRow icon={<Shuffle size={14} />} label="ترتيب الاختيارات عشوائي" desc={null}
          control={<ConfigToggle value={config.shuffle_choices} onToggle={() => apply('shuffle_choices', !config.shuffle_choices)} />}
        />

        <ConfigRow icon={<Layers size={14} />} label="ترتيب الأسئلة عشوائي" desc={null}
          control={<ConfigToggle value={config.shuffle_questions} onToggle={() => apply('shuffle_questions', !config.shuffle_questions)} />}
        />


        {/* Repeat entry */}
        <div style={{ padding: '12px 0', borderBottom: '1px solid var(--rule)' }}>
          <p className="folio" style={{ marginBottom: 8, fontSize: 9 }}>الدخول المتكرر للـ Deck</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
            {[
              { val: 'allow', label: 'مسموح', color: 'var(--ink)' },
              { val: 'badge', label: 'تحذير', color: 'var(--gold)' },
              { val: 'block', label: 'ممنوع', color: 'var(--alert)' },
            ].map(opt => (
              <button key={opt.val} onClick={() => apply('repeat_entry', opt.val)} className="ar" style={{
                padding: '7px 0', fontSize: 12, fontFamily: 'var(--arabic)', fontWeight: 600,
                border: `1px solid ${config.repeat_entry === opt.val ? opt.color : 'var(--rule)'}`,
                borderBottomWidth: config.repeat_entry === opt.val ? 2 : 1,
                background: config.repeat_entry === opt.val ? `color-mix(in srgb, ${opt.color} 8%, transparent)` : 'var(--paper)',
                color: config.repeat_entry === opt.val ? opt.color : 'var(--ink-3)',
                cursor: 'pointer',
              }}>{opt.label}</button>
            ))}
          </div>
        </div>

        {/* Scoring mode */}
        <div style={{ padding: '12px 0' }}>
          <p className="folio" style={{ marginBottom: 10, fontSize: 9 }}>نظام التقييم</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[
              { val: 'classic', label: 'كلاسيك', desc: 'أول واحد صح ياخد نقطة، الباقي صفر' },
              { val: 'custom',  label: 'كاستوم',  desc: 'أول واحد صح N نقطة، الباقي M نقطة' },
              { val: 'ranked',  label: 'ترتيبي',  desc: 'الأول N، الثاني N−X، الثالث N−2X…' },
            ].map(opt => (
              <div key={opt.val}>
                <button onClick={() => apply('scoring_mode', opt.val)} style={{
                  width: '100%', textAlign: 'right', padding: '10px 12px', cursor: 'pointer',
                  border: `1px solid ${config.scoring_mode === opt.val ? 'var(--ink)' : 'var(--rule)'}`,
                  borderBottomWidth: config.scoring_mode === opt.val ? 2 : 1,
                  background: config.scoring_mode === opt.val ? 'var(--paper-2)' : 'var(--paper)',
                  display: 'flex', alignItems: 'center', gap: 10,
                }}>
                  <div style={{
                    width: 14, height: 14, borderRadius: '50%', flexShrink: 0,
                    border: `2px solid ${config.scoring_mode === opt.val ? 'var(--ink)' : 'var(--rule)'}`,
                    background: config.scoring_mode === opt.val ? 'var(--ink)' : 'transparent',
                  }} />
                  <div className="ar">
                    <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{opt.label}</p>
                    <p style={{ fontSize: 11, color: 'var(--ink-4)' }}>{opt.desc}</p>
                  </div>
                </button>

                {config.scoring_mode === opt.val && (opt.val === 'custom' || opt.val === 'ranked') && (
                  <div style={{ display: 'flex', gap: 16, padding: '10px 12px', background: 'var(--paper-2)', borderBottom: '2px solid var(--ink)' }}>
                    <div>
                      <p className="ar" style={{ fontSize: 11, color: 'var(--ink-4)', marginBottom: 4 }}>
                        {opt.val === 'ranked' ? 'N (نقاط الأول)' : 'أول واحد صح'}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <input type="number" min={1} max={100} value={config.first_correct_points}
                          onChange={e => apply('first_correct_points', Math.max(1, Number(e.target.value)))}
                          style={{
                            width: 52, border: '1px solid var(--rule)', borderBottomWidth: 2,
                            background: 'var(--paper)', color: 'var(--ink)',
                            fontFamily: 'var(--mono)', fontSize: 13, padding: '4px 6px', outline: 'none', textAlign: 'center',
                          }}
                        />
                        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)' }}>نقطة</span>
                      </div>
                    </div>
                    <div>
                      <p className="ar" style={{ fontSize: 11, color: 'var(--ink-4)', marginBottom: 4 }}>
                        {opt.val === 'ranked' ? 'X (الفرق)' : 'باقي الصح'}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <input type="number" min={0} max={opt.val === 'ranked' ? 50 : 100}
                          value={opt.val === 'ranked' ? config.points_decrement : config.other_correct_points}
                          onChange={e => apply(opt.val === 'ranked' ? 'points_decrement' : 'other_correct_points', Math.max(0, Number(e.target.value)))}
                          style={{
                            width: 52, border: '1px solid var(--rule)', borderBottomWidth: 2,
                            background: 'var(--paper)', color: 'var(--ink)',
                            fontFamily: 'var(--mono)', fontSize: 13, padding: '4px 6px', outline: 'none', textAlign: 'center',
                          }}
                        />
                        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)' }}>نقطة</span>
                      </div>
                    </div>
                    {opt.val === 'ranked' && (
                      <div style={{ alignSelf: 'flex-end', paddingBottom: 6 }}>
                        <p style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' }}>
                          {config.first_correct_points}, {Math.max(0, config.first_correct_points - config.points_decrement)}, {Math.max(0, config.first_correct_points - 2 * config.points_decrement)}…
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}

// ── Fisher-Yates shuffle ──────────────────────────────────────────────────────


// ── Player Profile Modal ──────────────────────────────────────────────────────
function PlayerProfileModal({ player, onClose }) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(()=>{if(!player?.user_id)return;let active=true;profileRepository.get(player.user_id).then(data=>{if(active)setProfile(data)}).catch(()=>{}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[player?.user_id])

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} onClick={onClose} />
      <div style={{
        position: 'relative', width: '100%', maxWidth: 360,
        background: 'var(--paper)', border: '1px solid var(--rule)',
        borderTop: '3px double var(--rule-strong)', padding: 24,
      }}>
        <button onClick={onClose} style={{
          position: 'absolute', top: 14, left: 14, background: 'none', border: 'none',
          cursor: 'pointer', color: 'var(--ink-3)', display: 'flex',
        }}><X size={16} /></button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
          {player.avatar_url ? (
            <img src={player.avatar_url} alt="" style={{ width: 56, height: 56, borderRadius: '50%', border: '2px solid var(--ink)', objectFit: 'cover', flexShrink: 0 }} />
          ) : (
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              border: '2px solid var(--rule-strong)', background: 'var(--paper-3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <User size={22} style={{ color: 'var(--ink-3)' }} />
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 20, color: 'var(--ink)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {player.nickname}
            </h3>
            {player.score > 0 && (
              <p style={{ fontFamily: 'var(--mono)', fontSize: 14, fontWeight: 700, color: 'var(--navy)' }}>{player.score} pts</p>
            )}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-4)', fontSize: 13 }}>
              <Loader2 size={13} className="animate-spin" /> Loading…
            </div>
          ) : profile ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Mail size={13} style={{ color: 'var(--ink-4)', flexShrink: 0 }} />
                <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--ink-2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {profile.email || '—'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Phone size={13} style={{ color: 'var(--ink-4)', flexShrink: 0 }} />
                <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: profile.phone ? 'var(--ink-2)' : 'var(--ink-4)', fontStyle: !profile.phone ? 'italic' : 'normal' }}>
                  {profile.phone || 'لم يُضف رقم هاتف'}
                </span>
              </div>
            </>
          ) : (
            <p style={{ fontSize: 13, color: 'var(--ink-4)', fontStyle: 'italic' }}>لا توجد بيانات إضافية</p>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function HostGameRoom() {
  const { roomId }  = useParams()
  const { session } = useAuth()
  const navigate    = useNavigate()

  const [room, setRoom]         = useState(null)
  useGamePresence(roomId, !!session && room?.status !== 'finished')
  const [requests, setRequests] = useState([])
  const [players, setPlayers]   = useState([])
  const [presence, setPresence] = useState({})
  const [answers, setAnswers]   = useState([])
  const [revealResult, setRevealResult] = useState(null)
  const [processingRequests, setProcessingRequests] = useState(new Set())

  const [gameConfig, setGameConfig] = useState({
    scoring_mode: 'classic',
    shuffle_choices: false,
    first_correct_points: 3,
    other_correct_points: 1,
    points_decrement: 1,
    timer_seconds: 30,
    auto_mode: false,
    auto_timer: 45,
    shuffle_questions: false,
    auto_accept: false,
    repeat_entry: 'allow',
    unattended_mode: false,
  })
  const [playHistory, setPlayHistory] = useState({})

  const [toasts]             = useState([])
  const [downloadingLogs, setDownloadingLogs] = useState(false)
  const [gameResults, setGameResults] = useState(null)
  const [resultTab, setResultTab]     = useState('leaderboard')
  const [selectedPlayer, setSelectedPlayer] = useState(null)
  const [profileModal, setProfileModal]   = useState(null)

  const roomStatusRef      = useRef(null)
  const prevRoomRef        = useRef(null)

  // ── Host presence ─────────────────────────────────────────────────────────


  // ── Room subscription ─────────────────────────────────────────────────────
  const receiveRoomSnapshot = useCallback(data=>{if(!data)return;setGameConfig(prev=>({...prev,...data.config}));roomStatusRef.current=data.status;const prev=prevRoomRef.current;if(prev&&data.current_question_index!==prev.current_question_index){setAnswers([]);setRevealResult(null)}setRevealResult(data.status==='revealing'?data.reveal_data:null);if(data.status==='finished'&&prev?.status!=='finished')confetti({particleCount:150,spread:90,origin:{y:0.6}});prevRoomRef.current=data;setRoom(data);setRequests(Object.entries(data.join_requests||{}).map(([key,val])=>({key,...val})).filter(r=>r.status==='pending'));setPlayers(sortPlayers(Object.values(data.players||{})));setPresence(data.presence?.players||{});setPlayHistory(Object.fromEntries(Object.entries(data.join_requests||{}).map(([id,r])=>[id,r.played_count||0])));setAnswers(data.status==='playing'?Object.entries(data.answer_locks||{}).filter(([,locked])=>locked).map(([id])=>({user_id:id})):Object.values(data.answers?.[data.current_question_index]||{}))},[])
  useEffect(()=>{if(!session)return;return roomService.watch(roomId,receiveRoomSnapshot,error=>alert(error.message),{host:true})},[roomId,session,receiveRoomSnapshot])

  // ── Sync gameConfig to DB ────────────────────────────────────────────────


  // ── Fetch play history ────────────────────────────────────────────────────


  // ── Requests, players, presence, answers ──────────────────────────────────








  const changeGameConfig = next => {
    const value = typeof next === 'function' ? next(gameConfig) : next
    setGameConfig(value)
    if (room) roomService.config(roomId, room, value).catch(error => alert(error.message))
  }

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleRequest=async(reqKey,action)=>{setProcessingRequests(prev=>new Set(prev).add(reqKey));try{await roomService.approve(roomId,reqKey,action==='approved')}catch(error){alert(error.message)}finally{setProcessingRequests(prev=>{const next=new Set(prev);next.delete(reqKey);return next})}}

  // One start per room. A second click (double-click, or a slow network making
  // the first look ignored) re-shuffled the questions under players who were
  // already on Q1 — and once the hashed questions had synced back, `q.correct`
  // was gone, so the second pass hashed `undefined` and no answer could score.
  const startingRef = useRef(false)
  const startGame=async()=>{if(startingRef.current||!room)return;startingRef.current=true;try{const before=await roomService.get(roomId);await roomService.config(roomId,before,gameConfig);const current=await roomService.get(roomId);await roomService.start(roomId,current);receiveRoomSnapshot(await roomService.get(roomId))}catch(error){alert(error.message)}finally{startingRef.current=false}}

  const roomCommandLock = useRef(false)
  const [commandPending,setCommandPending] = useState(false)
  const runRoomCommand = async task => {
    if (!room || roomCommandLock.current) return
    roomCommandLock.current=true; setCommandPending(true)
    try {
      await task()
      receiveRoomSnapshot(await roomService.get(roomId))
    } catch(error) { alert(error.message) }
    finally { roomCommandLock.current=false; setCommandPending(false) }
  }
  const endCompetition=()=>runRoomCommand(()=>roomService.finish(roomId,room))
  const handleTogglePause=()=>runRoomCommand(async()=>{
    if(room.tournament_id){const data=await tournamentService.get(room.tournament_id);await tournamentService.pause(room.tournament_id,data.tournament)}
    else await roomService.pause(roomId,room)
  })
  const revealAnswer=()=>runRoomCommand(()=>roomService.reveal(roomId,room))
  const nextQuestion=()=>runRoomCommand(()=>roomService.next(roomId,room))
  const startCountdown=()=>runRoomCommand(()=>roomService.countdown(roomId,room))

  const downloadLogs=async()=>{setDownloadingLogs(true);try{const data=await roomService.get(roomId);const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`game-${roomId}.json`;a.click();URL.revokeObjectURL(url)}catch(error){alert(error.message)}finally{setDownloadingLogs(false)}}

  const collectGameResults=async()=>{try{const data=await roomService.get(roomId);setGameResults(data.results||Object.entries(data.players||{}).map(([id,p])=>({userId:id,username:p.nickname,score:p.score||0,avatar_url:p.avatar_url,activityLog:[],answers:Object.entries(data.answers||{}).filter(([,answers])=>answers[id]).map(([qi,answers])=>({question_index:Number(qi),...answers[id]}))})))}catch(error){alert(error.message)}}







  useEffect(() => {
    if (room?.status === 'finished' && !gameResults) {
      collectGameResults()


    }
  }, [room?.status, room?.questions, gameResults, roomId, players])

  const nextQImg = room?.questions?.questions?.[room?.current_question_index + 1]?.image_url
  useEffect(() => {
    if (!nextQImg) return
    const img = new Image(); img.src = nextQImg
  }, [nextQImg])

  // ── Loading ───────────────────────────────────────────────────────────────
  if (!room) return (
    <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <Loader2 size={20} className="animate-spin" style={{ color: 'var(--ink-3)' }} />
      <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-4)', letterSpacing: '0.1em' }}>LOADING ROOM…</span>
    </div>
  )

  const currentQ      = room.questions?.questions?.[room.current_question_index]
  const isRevealPhase = room.status === 'revealing'
  const totalPlayers  = players.length
  const answeredCount = answers.length
  const config        = room.config || { scoring_mode: 'classic' }

  const openPlayerProfile = (p) => setProfileModal(p)

  const card = (children, style = {}) => (
    <div style={{ border: '1px solid var(--rule)', borderBottomWidth: 2, background: 'var(--paper)', ...style }}>
      {children}
    </div>
  )

  const statusColor = { playing: 'var(--success)', revealing: 'var(--gold)', finished: 'var(--navy)', lobby: 'var(--ink-3)' }[room.status] || 'var(--ink-3)'

  return (
    <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)' }}>

      {/* ── Player Profile Modal ── */}
      {profileModal && <PlayerProfileModal player={profileModal} onClose={() => setProfileModal(null)} />}

      {/* ── Toast notifications ── */}
      {toasts.length > 0 && (
        <div style={{ position: 'fixed', right: 16, top: 80, zIndex: 200, display: 'flex', flexDirection: 'column', gap: 6, pointerEvents: 'none', maxWidth: 220 }}>
          {toasts.map(t => (
            <div key={t.id} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--paper)', border: '1px solid var(--success)', borderBottomWidth: 2,
              padding: '8px 12px',
            }}>
              <CheckCircle size={13} style={{ color: 'var(--success)', flexShrink: 0 }} />
              <span style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 13, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--ink)' }}>{t.nickname}</span>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)', flexShrink: 0 }}>{t.time_ms}ms</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '20px 20px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ── Header ── */}
        <div className="mr-host-room-header" style={{ borderBottom: '3px double var(--rule-strong)', paddingBottom: 16 }}>
          <div style={{ minWidth: 0 }}>
            <p style={{ fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 2 }}>
              HOST · GAME ROOM
            </p>
            <h1 dir={getDir(room.title, room.force_rtl)} style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 'clamp(20px, 4vw, 30px)', color: 'var(--ink)', margin: '0 0 6px', lineHeight: 1.15 }}>
              {room.title}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <p style={{ fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 700, color: 'var(--navy)', letterSpacing: '0.16em' }}>
                JOIN: {roomId}
              </p>
              <span style={{
                fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.12em', textTransform: 'uppercase',
                padding: '2px 8px', border: `1px solid ${statusColor}`, color: statusColor, borderRadius: 'var(--r-xs)',
              }}>{room.status}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {/* Quick toggles */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { key: 'auto_mode', label: 'AUTO', color: 'var(--gold)', icon: <Zap size={11} /> },
                { key: 'auto_accept', label: 'ACCEPT', color: 'var(--success)', icon: <UserCheck size={11} /> },
                { key: 'unattended_mode', label: 'AWAY', color: 'var(--burgundy)', icon: <Moon size={11} /> },
              ].map(t => (
                <button key={t.key}
                  onClick={() => {
                    if (t.key === 'unattended_mode') {
                      const next = !gameConfig.unattended_mode
                      changeGameConfig(prev => next ? { ...prev, unattended_mode: true, auto_accept: true, auto_mode: true } : { ...prev, unattended_mode: false })
                    } else {
                      changeGameConfig(prev => ({ ...prev, [t.key]: !prev[t.key] }))
                    }
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 'var(--r-xs)',
                    border: `1px solid ${gameConfig[t.key] ? t.color : 'var(--rule)'}`,
                    background: gameConfig[t.key] ? `color-mix(in srgb, ${t.color} 10%, transparent)` : 'none',
                    color: gameConfig[t.key] ? t.color : 'var(--ink-4)',
                    cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: 9.5, letterSpacing: '0.08em',
                  }}>
                  {t.icon} {t.label}
                </button>
              ))}
            </div>

            <div style={{ textAlign: 'right' }}>
              <p style={{ fontFamily: 'var(--mono)', fontSize: 20, fontWeight: 700, color: 'var(--ink)', lineHeight: 1 }}>{totalPlayers}</p>
              <p style={{ fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--ink-4)', letterSpacing: '0.1em' }}>PLAYERS</p>
            </div>

            {room.status !== 'finished' && (
              <button onClick={endCompetition} disabled={commandPending} style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 'var(--r-xs)',
                border: '1px solid var(--alert)', background: 'none', cursor: commandPending ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--mono)', fontSize: 9.5, letterSpacing: '0.1em',
                textTransform: 'uppercase', color: 'var(--alert)', opacity: commandPending ? 0.5 : 1,
              }}>
                <StopCircle size={12} /> {commandPending ? 'ENDING…' : 'END'}
              </button>
            )}
          </div>
        </div>

        {/* ── LOBBY ── */}
        {room.status === 'lobby' && (
          <div className="mr-host-lobby-grid">

            {/* Join Requests */}
            {card(
              <>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--rule)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <p style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-2)' }}>JOIN REQUESTS</p>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700, color: requests.length > 0 ? 'var(--burgundy)' : 'var(--ink-4)' }}>{requests.length}</span>
                </div>
                <div style={{ maxHeight: 280, overflowY: 'auto', padding: '8px 0' }}>
                  {requests.length === 0 ? (
                    <p style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)', textAlign: 'center', padding: '24px 16px', letterSpacing: '0.08em' }}>NO REQUESTS…</p>
                  ) : requests.map(req => {
                    const playCount = playHistory[req.key] || 0
                    const isRepeater = playCount > 0
                    const isBlocked  = isRepeater && gameConfig.repeat_entry === 'block'
                    return (
                      <div key={req.key} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '10px 16px', borderBottom: '1px solid var(--rule)',
                        borderRight: isBlocked ? '2px solid var(--alert)' : 'none',
                        background: isBlocked ? 'rgba(181,67,44,0.03)' : 'var(--paper)',
                      }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                            {req.player_avatar && <img src={req.player_avatar} alt="" style={{ width: 18, height: 18, borderRadius: '50%', flexShrink: 0 }} />}
                            <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {req.player_name}
                            </span>
                            {isRepeater && gameConfig.repeat_entry !== 'allow' && (
                              <span style={{
                                fontFamily: 'var(--mono)', fontSize: 9, padding: '1px 5px',
                                border: `1px solid ${isBlocked ? 'var(--alert)' : 'var(--gold)'}`,
                                color: isBlocked ? 'var(--alert)' : 'var(--gold)',
                              }}>{isBlocked ? '🚫' : '⚠️'} {playCount}x</span>
                            )}
                          </div>
                          <p style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.player_email}</p>
                        </div>
                        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                          {processingRequests.has(req.key) ? (
                            <Loader2 size={16} className="animate-spin" style={{ color: 'var(--ink-3)' }} />
                          ) : (
                            <>
                              <button aria-label={`قبول ${req.player_name || req.key}`} onClick={() => handleRequest(req.key, 'approved')} disabled={isBlocked} style={{
                                background: 'none', border: '1px solid var(--success)', padding: '4px 8px', cursor: isBlocked ? 'not-allowed' : 'pointer',
                                color: 'var(--success)', display: 'flex', alignItems: 'center', opacity: isBlocked ? 0.3 : 1,
                              }}><CheckCircle size={14} /></button>
                              <button aria-label={`رفض ${req.player_name || req.key}`} onClick={() => handleRequest(req.key, 'rejected')} style={{
                                background: 'none', border: '1px solid var(--alert)', padding: '4px 8px', cursor: 'pointer',
                                color: 'var(--alert)', display: 'flex', alignItems: 'center',
                              }}><XCircle size={14} /></button>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            )}

            {/* Right column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

              {/* A tournament qualifier: the players were already pulled into
                  this room and are staring at "waiting for the host". The only
                  Start button used to sit under the whole config panel, below
                  the fold on a laptop — put the one action that matters first. */}
              {room.tournament_id && (
                <div dir="rtl" style={{
                  border: '1px solid var(--gold)', borderTop: '3px solid var(--gold)',
                  background: 'rgba(176,137,68,0.06)', padding: '12px 14px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
                }}>
                  <p className="ar" style={{ fontFamily: 'var(--arabic)', fontSize: 14, fontWeight: 600, color: 'var(--ink)', margin: 0 }}>
                    {totalPlayers > 0
                      ? `${totalPlayers} لاعب جوه الروم ومستنيين — ابدأ التصفيات`
                      : 'مستني اللاعبين يدخلوا الروم…'}
                  </p>
                  <button onClick={startGame} disabled={totalPlayers === 0} style={{
                    padding: '10px 22px',
                    background: totalPlayers === 0 ? 'var(--rule)' : 'var(--ink)',
                    color: totalPlayers === 0 ? 'var(--ink-4)' : 'var(--paper)',
                    border: 'none', cursor: totalPlayers === 0 ? 'not-allowed' : 'pointer',
                    fontFamily: 'var(--arabic)', fontWeight: 700, fontSize: 15,
                    display: 'flex', alignItems: 'center', gap: 8,
                  }}>
                    <Play size={15} fill="currentColor" />
                    ابدأ التصفيات
                  </button>
                </div>
              )}

              {/* Players ready */}
              {card(
                <>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--rule)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <p style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-2)' }}>READY</p>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700, color: totalPlayers > 0 ? 'var(--success)' : 'var(--ink-4)' }}>{totalPlayers}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 6, padding: 12, maxHeight: 120, overflowY: 'auto' }}>
                    {totalPlayers === 0 ? (
                      <p style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)', letterSpacing: '0.08em', gridColumn: '1/-1' }}>WAITING FOR PLAYERS…</p>
                    ) : players.map(p => (
                      <button key={p.user_id} onClick={() => openPlayerProfile(p)} style={{
                        display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px',
                        border: '1px solid var(--rule)', background: 'none', cursor: 'pointer',
                        textAlign: 'left', transition: 'border-color 150ms',
                      }}>
                        {p.avatar_url ? <img src={p.avatar_url} alt="" style={{ width: 20, height: 20, borderRadius: '50%', flexShrink: 0 }} /> : <UserCheck size={13} style={{ color: 'var(--ink-4)', flexShrink: 0 }} />}
                        <span style={{ fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{p.nickname}</span>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, background: presence[p.user_id]?.online ? 'var(--success)' : 'var(--rule)' }} />
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* Config */}
              <GameConfigPanel config={gameConfig} onChange={changeGameConfig} />

              {/* Start */}
              <button onClick={startGame} disabled={totalPlayers === 0} style={{
                width: '100%', padding: '14px 0',
                background: totalPlayers === 0 ? 'var(--rule)' : 'var(--ink)',
                color: totalPlayers === 0 ? 'var(--ink-4)' : 'var(--paper)',
                border: 'none', cursor: totalPlayers === 0 ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--serif)', fontStyle: 'italic', fontWeight: 300, fontSize: 22,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                transition: 'opacity 150ms',
              }}>
                <Play size={18} fill="currentColor" />
                Start Game
              </button>
            </div>
          </div>
        )}

        {/* ── PLAYING & REVEALING ── */}
        {(room.status === 'playing' || room.status === 'revealing') && currentQ && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Question card */}
            {card(
              <div style={{ padding: '20px 20px 0' }}>
                {/* Progress + meta */}
                <div style={{ height: 2, background: 'var(--rule)', marginBottom: 16, position: 'relative' }}>
                  <div style={{
                    position: 'absolute', inset: 0, background: 'var(--ink)',
                    width: `${((room.current_question_index + 1) / room.questions.questions.length) * 100}%`,
                    transition: 'width 300ms',
                  }} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700, color: 'var(--navy)', letterSpacing: '0.1em' }}>
                    Q {room.current_question_index + 1} / {room.questions.questions.length}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)', padding: '2px 8px', border: '1px solid var(--rule)' }}>
                      {config.scoring_mode === 'classic' ? 'CLASSIC' : config.scoring_mode === 'custom' ? `${config.first_correct_points}/${config.other_correct_points}` : `RANKED ${config.first_correct_points}−${config.points_decrement}`}
                    </span>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: answeredCount === totalPlayers ? 'var(--success)' : 'var(--ink-3)', fontWeight: answeredCount === totalPlayers ? 700 : 400 }}>
                      {answeredCount}/{totalPlayers}
                    </span>
                  </div>
                </div>

                {room.countdown_started_at && (
                  <div style={{ marginBottom: 14 }}>
                    <CountdownBar
                      startedAt={room.countdown_started_at}
                      duration={room.countdown_duration}
                      isPaused={room.is_paused}
                      pausedRemainingMs={room.paused_remaining_ms}
                    />
                  </div>
                )}

                {room.is_paused && (
                  <div style={{
                    background: 'rgba(176,137,68,0.12)', border: '1px solid var(--gold)',
                    padding: '10px 14px', marginBottom: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    borderRadius: 2,
                  }}>
                    <span className="ar" style={{ color: 'var(--gold)', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>⏸</span> المسابقة موقوفة مؤقتاً — الزمن متوقف بالكامل
                    </span>
                    <button
                      onClick={handleTogglePause}
                      disabled={commandPending}
                      style={{
                        padding: '4px 12px', background: 'var(--gold)', color: '#fff', border: 'none',
                        borderRadius: 2, cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700
                      }}
                    >
                      استئناف
                    </button>
                  </div>
                )}

                <h2 dir={getDir(currentQ.question, room.force_rtl)} style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 'clamp(16px, 2.5vw, 22px)', color: 'var(--ink)', margin: '0 0 16px', lineHeight: 1.45 }}>
                  <MathText text={currentQ.question} dir={room.force_rtl ? 'rtl' : 'auto'} />
                </h2>

                {currentQ.image_url && (
                  <div style={{ marginBottom: 16 }}>
                    <QuestionImage src={currentQ.image_url} style={{ width: '100%', maxHeight: 220, objectFit: 'contain', border: '1px solid var(--rule)' }} />
                  </div>
                )}

                <div className="mr-choice-grid" style={{ marginBottom: 16 }}>
                  {currentQ.choices.map((choice, i) => {
                    const isCorrect = i === room.revealed_correct_index
                    const count     = answers.filter(a => a.selected_choice === i).length
                    return (
                      <div key={i} dir={getDir(choice, room.force_rtl)} style={{
                        padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        border: isRevealPhase
                          ? isCorrect ? '2px solid var(--success)' : '1px solid var(--rule)'
                          : '1px solid var(--rule)',
                        borderBottomWidth: isRevealPhase && isCorrect ? 3 : isRevealPhase ? 1 : 2,
                        background: isRevealPhase && isCorrect ? 'rgba(60,110,71,0.06)' : isRevealPhase ? 'var(--paper-2)' : 'var(--paper)',
                        opacity: isRevealPhase && !isCorrect ? 0.55 : 1,
                        transition: 'all 200ms',
                      }}>
                        <span style={{ fontSize: 14, color: isRevealPhase && isCorrect ? 'var(--success)' : 'var(--ink)', fontWeight: isRevealPhase && isCorrect ? 600 : 400 }}>
                          <MathText text={choice} dir={room.force_rtl ? 'rtl' : 'auto'} />
                        </span>
                        <span style={{ fontFamily: 'var(--mono)', fontSize: 16, fontWeight: 700, color: isRevealPhase && isCorrect ? 'var(--success)' : 'var(--ink-3)', marginLeft: 10, flexShrink: 0 }}>
                          {count}
                        </span>
                      </div>
                    )
                  })}
                </div>

                {/* Honor roll */}
                {isRevealPhase && revealResult && (
                  <div style={{ borderTop: '1px solid var(--rule)', padding: '16px 0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Star size={13} style={{ color: 'var(--gold)' }} />
                        <p className="folio" style={{ fontSize: 9 }}>لوحة شرف السؤال</p>
                      </div>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)' }}>{revealResult.correct_count} إجابة صحيحة</span>
                    </div>

                    {revealResult.winners?.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 6, maxHeight: 240, overflowY: 'auto' }}>
                        {revealResult.winners.map(w => (
                          <div key={w.user_id} style={{
                            display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
                            border: `1px solid ${w.rank === 1 ? 'var(--gold)' : 'var(--rule)'}`,
                            borderBottomWidth: w.rank <= 3 ? 2 : 1,
                          }}>
                            <span style={{
                              fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, flexShrink: 0,
                              color: w.rank === 1 ? 'var(--gold)' : w.rank === 2 ? 'var(--ink-3)' : w.rank === 3 ? 'var(--burgundy)' : 'var(--ink-4)',
                            }}>#{w.rank}</span>
                            <span style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 14, color: 'var(--ink)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.nickname}</span>
                            <div style={{ textAlign: 'right', flexShrink: 0 }}>
                              <p style={{ fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700, color: 'var(--navy)' }}>+{w.points}</p>
                              <p style={{ fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--ink-4)' }}>{w.time_ms}ms</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '20px 0' }}>
                        <XCircle size={28} style={{ color: 'var(--rule)', display: 'block', margin: '0 auto 8px' }} />
                        <p className="ar" style={{ fontSize: 13, color: 'var(--ink-4)' }}>ما حدش أجاب صح!</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Controls */}
                <div style={{ borderTop: '1px solid var(--rule)', padding: '14px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {room.status === 'playing' ? (
                      <button onClick={startCountdown} disabled={!!room.countdown_started_at || commandPending || room.is_paused} style={{
                        display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px',
                        border: '1px solid var(--rule)', borderBottomWidth: 2,
                        background: 'none', cursor: (room.countdown_started_at || commandPending || room.is_paused) ? 'not-allowed' : 'pointer',
                        fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
                        color: (room.countdown_started_at || room.is_paused) ? 'var(--ink-4)' : 'var(--ink)',
                        opacity: (room.countdown_started_at || commandPending || room.is_paused) ? 0.4 : 1,
                      }}>
                        <Timer size={13} />
                        {room.countdown_started_at ? 'COUNTING…' : `COUNTDOWN ${room.config?.timer_seconds || 30}s`}
                      </button>
                    ) : null}

                    {(room.status === 'playing' || room.status === 'revealing') && (
                      <button
                        onClick={handleTogglePause}
                        disabled={commandPending}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px',
                          border: `1px solid ${room.is_paused ? 'var(--gold)' : 'var(--rule)'}`, borderBottomWidth: 2,
                          background: room.is_paused ? 'rgba(176,137,68,0.1)' : 'none',
                          cursor: commandPending ? 'wait' : 'pointer',
                          fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
                          color: room.is_paused ? 'var(--gold)' : 'var(--ink)',
                          fontWeight: room.is_paused ? 700 : 500,
                        }}
                      >
                        {room.is_paused ? <Play size={13} /> : <Pause size={13} />}
                        {room.is_paused ? 'RESUME GAME' : 'PAUSE GAME'}
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
                    {room.status === 'playing' && (
                      <button onClick={revealAnswer} disabled={commandPending || room.is_paused} style={{
                        display: 'flex', alignItems: 'center', gap: 6, padding: '10px 20px',
                        background: room.is_paused ? 'var(--ink-4)' : 'var(--gold)', color: 'var(--paper)',
                        border: 'none', cursor: (commandPending || room.is_paused) ? 'not-allowed' : 'pointer',
                        fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
                        opacity: (commandPending || room.is_paused) ? 0.5 : 1,
                      }}>
                        <Eye size={14} /> {commandPending ? '…' : 'REVEAL'}
                      </button>
                    )}
                    {room.status === 'revealing' && (
                      <button onClick={nextQuestion} disabled={commandPending || room.is_paused} style={{
                        display: 'flex', alignItems: 'center', gap: 6, padding: '10px 20px',
                        background: room.is_paused ? 'var(--ink-4)' : 'var(--ink)', color: 'var(--paper)',
                        border: 'none', cursor: room.is_paused ? 'not-allowed' : 'pointer',
                        fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
                        opacity: room.is_paused ? 0.5 : 1,
                      }}>
                        NEXT <SkipForward size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Live Leaderboard */}
            {card(
              <>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--rule)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Trophy size={13} style={{ color: 'var(--gold)' }} />
                  <p style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-2)' }}>LIVE LEADERBOARD</p>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 6, padding: 12 }}>
                  {players.slice(0, 8).map((p, idx) => (
                    <button key={p.user_id} onClick={() => openPlayerProfile(p)} style={{
                      display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
                      border: '1px solid var(--rule)', background: 'none', cursor: 'pointer',
                      transition: 'border-color 150ms',
                    }}>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)', flexShrink: 0 }}>#{idx + 1}</span>
                      <span style={{ fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, color: 'var(--ink)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.nickname}</span>
                      {!presence[p.user_id]?.online && <WifiOff size={11} style={{ color: 'var(--alert)', flexShrink: 0 }} />}
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 700, color: 'var(--navy)', flexShrink: 0 }}>{p.score}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Late-join requests */}
            {requests.length > 0 && (
              <div style={{ border: '1px solid var(--gold)', borderBottomWidth: 2, background: 'rgba(176,137,68,0.04)' }}>
                <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(176,137,68,0.3)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <UserCheck size={13} style={{ color: 'var(--gold)' }} />
                  <p className="ar" style={{ fontFamily: 'var(--arabic)', fontSize: 13, fontWeight: 600, color: 'var(--gold)' }}>
                    طلبات دخول متأخر — فاتهم {room.current_question_index} سؤال
                  </p>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, padding: '1px 6px', border: '1px solid var(--gold)', color: 'var(--gold)' }}>{requests.length}</span>
                </div>
                <div style={{ padding: '8px 0' }}>
                  {requests.map(req => (
                    <div key={req.key} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '8px 16px', borderBottom: '1px solid rgba(176,137,68,0.15)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                        {req.player_avatar && <img src={req.player_avatar} alt="" style={{ width: 20, height: 20, borderRadius: '50%', flexShrink: 0 }} />}
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.player_name}</p>
                          <p style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.player_email}</p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0, marginLeft: 10 }}>
                        {processingRequests.has(req.key) ? (
                          <Loader2 size={14} className="animate-spin" style={{ color: 'var(--ink-3)' }} />
                        ) : (
                          <>
                            <button aria-label={`قبول ${req.player_name || req.key}`} onClick={() => handleRequest(req.key, 'approved')} style={{ background: 'none', border: '1px solid var(--success)', padding: '3px 7px', cursor: 'pointer', color: 'var(--success)', display: 'flex', alignItems: 'center' }}><CheckCircle size={13} /></button>
                            <button aria-label={`رفض ${req.player_name || req.key}`} onClick={() => handleRequest(req.key, 'rejected')} style={{ background: 'none', border: '1px solid var(--alert)', padding: '3px 7px', cursor: 'pointer', color: 'var(--alert)', display: 'flex', alignItems: 'center' }}><XCircle size={13} /></button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── FINISHED ── */}
        {room.status === 'finished' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Tab bar */}
            <div style={{ display: 'flex', borderBottom: '3px double var(--rule-strong)' }}>
              {[
                { key: 'leaderboard', label: 'ترتيب الأبطال', icon: <Trophy size={13} /> },
                { key: 'security',    label: 'التحقيق الأمني', icon: <Shield size={13} /> },
              ].map(t => (
                <button key={t.key} onClick={() => setResultTab(t.key)} className="ar" style={{
                  display: 'flex', alignItems: 'center', gap: 6, padding: '12px 20px',
                  border: 'none', borderBottom: `3px solid ${resultTab === t.key ? 'var(--ink)' : 'transparent'}`,
                  marginBottom: -3, background: 'none', cursor: 'pointer',
                  fontFamily: 'var(--arabic)', fontWeight: 600, fontSize: 13,
                  color: resultTab === t.key ? 'var(--ink)' : 'var(--ink-4)',
                }}>
                  {t.icon} {t.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            {selectedPlayer ? (
              <div>
                <button onClick={() => setSelectedPlayer(null)} style={{
                  display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16,
                  padding: '8px 16px', border: '1px solid var(--rule)', background: 'none',
                  cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: 10,
                  letterSpacing: '0.1em', color: 'var(--ink-3)',
                }}>
                  ← BACK TO REPORT
                </button>
                <ActivityLogViewer username={selectedPlayer.username} activityLog={selectedPlayer.activityLog} suspicionIndicators={selectedPlayer.indicators || []} />
              </div>
            ) : resultTab === 'leaderboard' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Top 3 */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  {players.slice(0, 3).map((p, idx) => {
                    const rankColor = ['var(--gold)', 'var(--ink-3)', 'var(--burgundy)'][idx]
                    const medals    = ['🥇', '🥈', '🥉']
                    return (
                      <div key={p.user_id} style={{
                        border: `1px solid ${rankColor}`, borderBottomWidth: 3, borderRadius: 'var(--r-sm)',
                        padding: '20px 16px', textAlign: 'center',
                        background: `color-mix(in srgb, ${rankColor} 5%, transparent)`,
                      }}>
                        <p style={{ fontSize: 28, marginBottom: 8 }}>{medals[idx]}</p>
                        <h3 style={{ fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 18, color: 'var(--ink)', margin: '0 0 10px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.nickname}</h3>
                        <p style={{ fontFamily: 'var(--mono)', fontSize: 22, fontWeight: 700, color: rankColor }}>{p.score}</p>
                        <p className="folio" style={{ fontSize: 9, marginTop: 4 }}>{['CHAMPION', 'RUNNER-UP', 'THIRD'][idx]}</p>
                      </div>
                    )
                  })}
                </div>

                {/* Full table */}
                {card(
                  <div className="mr-table-scroll">
                  <table style={{ width: '100%', minWidth: 320, borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--rule-strong)' }}>
                        <th className="folio" style={{ padding: '10px 16px', textAlign: 'left', fontSize: 9 }}>#</th>
                        <th className="folio" style={{ padding: '10px 16px', textAlign: 'left', fontSize: 9 }}>PLAYER</th>
                        <th className="folio" style={{ padding: '10px 16px', textAlign: 'center', fontSize: 9 }}>SCORE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {players.map((p, idx) => (
                        <tr key={p.user_id} onClick={() => openPlayerProfile(p)} style={{
                          borderBottom: '1px solid var(--rule)',
                          background: idx < 3 ? `color-mix(in srgb, var(--gold) 3%, transparent)` : 'transparent',
                          cursor: 'pointer',
                        }}>
                          <td style={{ padding: '10px 16px' }}>
                            <span style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, color: idx < 3 ? 'var(--gold)' : 'var(--ink-4)' }}>#{idx + 1}</span>
                          </td>
                          <td style={{ padding: '10px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              {p.avatar_url ? (
                                <img src={p.avatar_url} alt="" style={{ width: 28, height: 28, borderRadius: '50%', border: '1px solid var(--rule)', objectFit: 'cover', flexShrink: 0 }} />
                              ) : (
                                <div style={{ width: 28, height: 28, borderRadius: '50%', border: '1px solid var(--rule)', background: 'var(--paper-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  <span style={{ fontFamily: 'var(--serif)', fontSize: 11, color: 'var(--ink-3)' }}>{p.nickname?.[0]}</span>
                                </div>
                              )}
                              <span style={{ fontFamily: 'var(--sans)', fontWeight: 600, fontSize: 14, color: 'var(--ink)' }}>{p.nickname}</span>
                            </div>
                          </td>
                          <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                            <span style={{ fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 15, color: 'var(--navy)' }}>{p.score}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {room?.tournament_id && (
                  <div style={{ border: '1px solid var(--navy)', borderBottomWidth: 2, padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, background: 'rgba(45,62,92,0.04)' }}>
                    <div>
                      <p className="ar" style={{ fontFamily: 'var(--arabic)', fontWeight: 600, fontSize: 14, color: 'var(--navy)' }}>انتهت مرحلة FFA 🏆</p>
                      <p className="ar" style={{ fontSize: 12, color: 'var(--ink-4)', marginTop: 4 }}>تحقق من النتائج أدناه، ثم انتقل للـ Bracket من لوحة التحكم.</p>
                    </div>
                    <button onClick={() => navigate('/host/dashboard')} style={{
                      flexShrink: 0, padding: '8px 16px', border: '1px solid var(--rule)',
                      background: 'none', cursor: 'pointer', fontFamily: 'var(--mono)',
                      fontSize: 10, letterSpacing: '0.1em', color: 'var(--ink-3)',
                    }}>← DASHBOARD</button>
                  </div>
                )}
                {gameResults ? (
                  <HostGameReport gameResults={gameResults} onViewDetails={setSelectedPlayer} />
                ) : (
                  <div style={{ padding: '64px 0', textAlign: 'center' }}>
                    <Loader2 size={32} className="animate-spin" style={{ color: 'var(--ink-3)', display: 'block', margin: '0 auto 16px' }} />
                    <p className="ar" style={{ color: 'var(--ink-4)', fontSize: 14 }}>جاري تحضير تقرير التحقيق…</p>
                  </div>
                )}
              </div>
            )}

            {/* Footer actions */}
            <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button onClick={downloadLogs} disabled={downloadingLogs} style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '10px 20px',
                border: '1px solid var(--rule)', background: 'none', cursor: downloadingLogs ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', color: 'var(--ink-3)',
                opacity: downloadingLogs ? 0.5 : 1,
              }}>
                {downloadingLogs ? <><Loader2 size={13} className="animate-spin" /> DOWNLOADING…</> : <><Trophy size={13} style={{ color: 'var(--gold)' }} /> DOWNLOAD LOGS (.txt)</>}
              </button>
              <button onClick={() => navigate('/host/dashboard')} style={{
                padding: '10px 28px', background: 'var(--ink)', color: 'var(--paper)',
                border: 'none', cursor: 'pointer',
                fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
              }}>← DASHBOARD</button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
