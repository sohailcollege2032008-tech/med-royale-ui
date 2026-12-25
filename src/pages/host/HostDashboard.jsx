
import { roomService } from '../../services/gameService'
import { tournamentService } from '../../services/tournamentService'
import { deckRepository } from '../../repositories/deckRepository'
import { profileRepository } from '../../repositories/profileRepository'
import { storageService } from '../../services/storageService'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'

import { Swords } from 'lucide-react'


import { useAuthStore } from '../../stores/authStore'
import { Link, useNavigate } from 'react-router-dom'
import { FileText, Bell, Trophy, X, CheckCheck } from 'lucide-react'
import UploadQuestionsModal from '../../components/host/UploadQuestionsModal'
import QuestionBankModal from '../../components/host/QuestionBankModal'
import AgentLinksPanel from '../../components/host/AgentLinksPanel'
import { track } from '../../lib/analytics.js'


export default function HostDashboard() {
  const profile = useAuthStore(state => state.profile)
  const session = useAuthStore(state => state.session)
  const navigate = useNavigate()
  const [banks, setBanks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showUpload, setShowUpload] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [selectedBank, setSelectedBank] = useState(null)
  const [activeRoom,       setActiveRoom]       = useState(null)
  const [activeTournaments, setActiveTournaments] = useState([])
  const [notifications, setNotifications] = useState([])
  const [showNotifications, setShowNotifications] = useState(false)

  useEffect(() => {
    if (profile) fetchBanks()
  }, [profile])

  useEffect(() => { if (!profile) return; let active=true; roomService.active().then(data=>{if(active)setActiveRoom(data)}).catch(()=>{}); return()=>{active=false} }, [profile])

  useEffect(() => { if (!session) return; return tournamentService.watchList(session.authUserId, items => setActiveTournaments(items.filter(t => t.host_id === session.uid && ['registration','ffa','transition','bracket'].includes(t.status)))) }, [session])

  useEffect(() => { if (!session) return; return profileRepository.watchNotifications(session.authUserId, setNotifications) }, [session])

  const markAllRead = async () => { await Promise.all(notifications.filter(n=>!n.read).map(n=>profileRepository.markRead(n.id))) }

  const fetchBanks = async () => { setLoading(true); try { setBanks(await deckRepository.list('mine')) } catch(err){alert(err.message)} finally{setLoading(false)} }

  const handleDelete = async id => { if(!window.confirm('حذف بنك الأسئلة ده؟')) return; setDeletingId(id); try { const bank=await deckRepository.edit(id); await deckRepository.remove(id,bank.revision); setBanks(prev=>prev.filter(b=>b.id!==id)) } catch(err){alert(err.message)} finally{setDeletingId(null)} }

  const handleStartGame = async bank => { try { const result=await roomService.create(bank.id, bank.title+' Room'); track('room_created'); navigate(`/host/game/${result.id || result.code}`) } catch(err){alert(err.message)} }

  const handleBankUpdate = (bankId, updatedQuestions, updatedTitle, fullBankUpdate = null) => {
    setBanks(prev => prev.map(b =>
      b.id === bankId
        ? (fullBankUpdate ? { ...b, ...fullBankUpdate } : { ...b, questions: updatedQuestions, title: updatedTitle, question_count: updatedQuestions.questions.length })
        : b
    ))
    setSelectedBank(prev => prev && prev.id === bankId
      ? (fullBankUpdate ? { ...prev, ...fullBankUpdate } : { ...prev, questions: updatedQuestions, title: updatedTitle })
      : prev
    )
  }

  const handleSignOut = async () => { useAuthStore.getState().signOut() }
  const openSource = async (event, assetRef) => {
    event.preventDefault(); event.stopPropagation()
    const tab = window.open('about:blank', '_blank')
    if (tab) tab.opener = null
    try {
      const url = await storageService.resolve(assetRef)
      if (tab) tab.location.href = url
      else alert('اسمح بفتح نافذة المصدر وحاول تاني')
    } catch (error) { tab?.close(); alert(error.message) }
  }

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <div className="paper-grain" style={{ minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', padding: '0 0 60px' }}>

      {/* ── Masthead ───────────────────────────────────────────────────── */}
      <header style={{
        borderBottom: '3px double var(--rule-strong)', padding: '13px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <svg width={28} height={28} viewBox="0 0 100 100" fill="none" aria-label="Med Royale">
            <circle cx="50" cy="50" r="46" stroke="var(--ink)" strokeWidth="1.5" />
            <circle cx="50" cy="50" r="40" stroke="var(--ink)" strokeWidth="0.75" opacity="0.4" />
            <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
              fontFamily="Fraunces, Georgia, serif" fontSize="28" fontWeight="500" fill="var(--ink)">MR</text>
          </svg>
          <div>
            <p style={{ fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 1 }}>MED ROYALE</p>
            <p style={{ fontFamily: 'var(--serif)', fontSize: 18, fontWeight: 400, color: 'var(--ink)', lineHeight: 1 }}>Host Dashboard</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Bell */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => { setShowNotifications(v => !v); if (!showNotifications) markAllRead() }}
              style={{
                position: 'relative', background: 'none',
                border: '1px solid var(--rule)', padding: '6px 8px', cursor: 'pointer',
                color: 'var(--ink-3)', display: 'flex', alignItems: 'center',
              }}
            >
              <Bell size={14} />
              {unreadCount > 0 && (
                <span style={{
                  position: 'absolute', top: -5, right: -5,
                  width: 16, height: 16, borderRadius: '50%',
                  background: 'var(--burgundy)', color: 'var(--paper)',
                  fontSize: 9, fontFamily: 'var(--mono)', fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>{unreadCount}</span>
              )}
            </button>

            {showNotifications && createPortal(
              <>
                <div className="fixed inset-0 z-[49998]" onClick={() => setShowNotifications(false)} />
                <div style={{
                  position: 'fixed', top: 64, right: 20, width: 300, zIndex: 49999,
                  background: 'var(--paper)', border: '1px solid var(--rule)',
                  borderTop: '3px double var(--rule-strong)', boxShadow: 'var(--shadow-3)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid var(--rule)' }}>
                    <button onClick={() => setShowNotifications(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', display: 'flex' }}>
                      <X size={13} />
                    </button>
                    <span className="folio">الإشعارات</span>
                  </div>
                  <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    {notifications.length === 0 ? (
                      <p className="ar" style={{ color: 'var(--ink-4)', fontSize: 13, textAlign: 'center', padding: '28px 16px' }}>لا توجد إشعارات</p>
                    ) : notifications.map(n => (
                      <div key={n.id} style={{
                        padding: '12px 14px', borderBottom: '1px solid var(--rule)',
                        background: !n.read ? 'rgba(156,59,46,0.04)' : 'transparent',
                      }}>
                        {n.type === 'game_finished' && (
                          <div dir="rtl" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                              {!n.read && <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--burgundy)', flexShrink: 0 }} />}
                              <span className="ar" style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink)' }}>{n.room_title}</span>
                              <Trophy size={12} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                            </div>
                            <p className="ar" style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                              {n.winner_nickname ? `الفايز: ${n.winner_nickname} · ` : ''}
                              {n.total_players} لاعب
                            </p>
                            {n.results_url && (
                              <button onClick={() => { setShowNotifications(false); navigate(n.results_url) }}
                                className="folio" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--burgundy)', fontSize: 9, textAlign: 'right' }}>
                                → عرض النتائج
                              </button>
                            )}
                            {n.created_at && (
                              <p style={{ fontFamily: 'var(--mono)', color: 'var(--ink-4)', fontSize: 10 }}>
                                {new Date(n.created_at).toLocaleString('ar-EG')}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  {notifications.length > 0 && (
                    <div style={{ padding: '10px 14px', borderTop: '1px solid var(--rule)', display: 'flex', justifyContent: 'flex-end' }}>
                      <button onClick={markAllRead} className="ar" style={{
                        display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none',
                        cursor: 'pointer', fontSize: 11, color: 'var(--ink-3)', fontFamily: 'var(--arabic)',
                      }}>
                        <CheckCheck size={11} /> تحديد الكل كمقروء
                      </button>
                    </div>
                  )}
                </div>
              </>,
              document.body
            )}
          </div>

          <Link to="/player/decks" style={{
            padding: '6px 14px', border: '1px solid var(--rule)', background: 'none',
            fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: 'var(--ink-3)', textDecoration: 'none',
          }}>DECKS</Link>

          <button onClick={handleSignOut} style={{
            padding: '6px 14px', border: '1px solid var(--alert)', background: 'none',
            fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: 'var(--alert)', cursor: 'pointer',
          }}>SIGN OUT</button>
        </div>
      </header>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px 0' }}>

        {/* ── Active game rejoin banner ─────────────────────────────────── */}
        {activeRoom && (
          <div style={{
            border: '1px solid var(--navy)', borderBottomWidth: 3,
            padding: '16px 20px', marginBottom: 20,
            background: 'rgba(45,62,92,0.05)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
          }}>
            <div style={{ minWidth: 0 }}>
              <p className="folio" style={{ fontSize: 9, color: 'var(--navy)', marginBottom: 4 }}>ACTIVE GAME ROOM</p>
              <h3 className="ar" style={{ fontFamily: 'var(--serif)', fontSize: 20, fontWeight: 400, color: 'var(--ink)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeRoom.title}
              </h3>
              <p style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)', marginTop: 3 }}>
                CODE: <strong style={{ color: 'var(--navy)', letterSpacing: '0.18em' }}>{activeRoom.code}</strong>
              </p>
            </div>
            <Link to={`/host/game/${activeRoom.code}`} style={{
              flexShrink: 0, padding: '10px 20px',
              background: 'var(--ink)', color: 'var(--paper)',
              fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em',
              textTransform: 'uppercase', textDecoration: 'none', border: 'none',
            }}>REJOIN →</Link>
          </div>
        )}

        {/* ── Active tournament banner ──────────────────────────────────── */}
        {activeTournaments.length > 1 && (
          <div style={{
            border: '1px solid var(--alert)', borderBottomWidth: 3,
            padding: '12px 20px', marginBottom: 12,
            background: 'color-mix(in srgb, var(--alert) 6%, transparent)',
          }}>
            <p className="folio" style={{ fontSize: 9, color: 'var(--alert)', marginBottom: 4 }}>
              {activeTournaments.length} TOURNAMENTS RUNNING
            </p>
            <p className="ar" style={{ fontFamily: 'var(--sans)', fontSize: 13, color: 'var(--ink-2)', margin: 0, lineHeight: 1.6 }}>
              في أكثر من بطولة شغالة في نفس الوقت — اللاعبون ممكن يدخلوا واحدة وأنت في التانية.
              أنهِ البطولات القديمة قبل ما تبدأ بطولة جديدة.
            </p>
          </div>
        )}

        {activeTournaments.map(t => {
          const statusLabel = {
            registration: { text: 'REGISTRATION OPEN', color: 'var(--gold)' },
            ffa:          { text: 'FFA IN PROGRESS',   color: 'var(--alert)' },
            transition:   { text: 'TRANSITIONING',     color: 'var(--navy)' },
            bracket:      { text: 'BRACKET ACTIVE',    color: 'var(--burgundy)' },
          }[t.status] || { text: String(t.status).toUpperCase(), color: 'var(--ink-3)' }

          const url = t.status === 'registration'
            ? `/tournament/${t.id}/lobby`
            : t.status === 'ffa' && t.ffa_room_id
              ? `/host/game/${t.ffa_room_id}`
              : `/tournament/${t.id}/bracket`

          return (
            <div key={t.id} style={{
              border: `1px solid ${statusLabel.color}`, borderBottomWidth: 3,
              padding: '16px 20px', marginBottom: 20,
              background: `color-mix(in srgb, ${statusLabel.color} 5%, transparent)`,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
            }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Swords size={12} style={{ color: statusLabel.color, flexShrink: 0 }} />
                  <p className="folio" style={{ fontSize: 9, color: statusLabel.color }}>{statusLabel.text}</p>
                </div>
                <h3 className="ar" style={{ fontFamily: 'var(--serif)', fontSize: 18, fontWeight: 400, color: 'var(--ink)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {t.title}
                </h3>
                {t.code && (
                  <p style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', marginTop: 3 }}>
                    CODE: <strong style={{ color: statusLabel.color, letterSpacing: '0.14em' }}>{t.code}</strong>
                  </p>
                )}
              </div>
              <Link to={url} style={{
                flexShrink: 0, padding: '10px 20px',
                background: 'var(--ink)', color: 'var(--paper)',
                fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em',
                textTransform: 'uppercase', textDecoration: 'none',
              }}>متابعة →</Link>
            </div>
          )
        })}

        <AgentLinksPanel />

        {/* ── Question Banks ────────────────────────────────────────────── */}
        <div style={{ border: '1px solid var(--rule)', borderBottomWidth: 3 }}>

          {/* Section header */}
          <div style={{
            borderBottom: '1px solid var(--rule)', padding: '20px 20px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
          }}>
            <h2 style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 24, color: 'var(--ink)', margin: 0 }}>
              Question Banks
            </h2>
            <div style={{ display: 'flex', gap: 12 }}>
              <button onClick={() => navigate('/tournament/create')} style={{
                padding: '14px 28px', border: '2px solid var(--gold)',
                background: 'color-mix(in srgb, var(--gold) 12%, var(--paper))', cursor: 'pointer',
                fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, letterSpacing: '0.15em',
                textTransform: 'uppercase', color: 'var(--gold)',
                transition: 'all 140ms', position: 'relative', overflow: 'hidden',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'color-mix(in srgb, var(--gold) 22%, var(--paper))'
                e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--gold) 120%, var(--gold))'
                e.currentTarget.style.transform = 'translateY(-2px)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'color-mix(in srgb, var(--gold) 12%, var(--paper))'
                e.currentTarget.style.borderColor = 'var(--gold)'
                e.currentTarget.style.transform = 'translateY(0)'
              }}>
                🏆 CREATE TOURNAMENT
              </button>
              <button onClick={() => setShowUpload(true)} style={{
                padding: '14px 32px', border: 'none',
                background: 'var(--ink)', borderBottom: '4px solid color-mix(in srgb, var(--ink) 60%, black)',
                cursor: 'pointer',
                fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 700, letterSpacing: '0.15em',
                textTransform: 'uppercase', color: 'var(--paper)',
                transition: 'filter 140ms, transform 80ms',
                boxShadow: 'var(--shadow-2)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.filter = 'brightness(1.15)'
                e.currentTarget.style.transform = 'translateY(-2px)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.filter = 'brightness(1)'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
              onMouseDown={e => e.currentTarget.style.transform = 'translateY(0px)'}
              onMouseUp={e => e.currentTarget.style.transform = 'translateY(-2px)'}>
                ⬆ UPLOAD BANK
              </button>
            </div>
          </div>

          {/* Banks list */}
          {loading ? (
            <div style={{ padding: '48px 20px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-4)', letterSpacing: '0.1em' }}>
              LOADING…
            </div>
          ) : banks.length === 0 ? (
            <div style={{ padding: '64px 20px', textAlign: 'center' }}>
              <p style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 28, color: 'var(--ink)', marginBottom: 10 }}>
                No banks yet.
              </p>
              <p className="ar" style={{ fontSize: 14, color: 'var(--ink-4)', marginBottom: 24 }}>ارفع ملف JSON أو استخدم الذكاء الاصطناعي لاستخراج الأسئلة</p>
              <button onClick={() => setShowUpload(true)} style={{
                padding: '10px 24px', border: '1px solid var(--ink)', background: 'var(--ink)',
                color: 'var(--paper)', fontFamily: 'var(--mono)', fontSize: 10,
                letterSpacing: '0.1em', textTransform: 'uppercase', cursor: 'pointer',
              }}>+ UPLOAD FIRST BANK</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
              {banks.map((bank) => (
                <div key={bank.id} style={{
                  borderRight: '1px solid var(--rule)',
                  borderBottom: '1px solid var(--rule)',
                  padding: '22px 20px',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16,
                }}>
                  <div>
                    <h3 style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 20, color: 'var(--ink)', margin: '0 0 12px', lineHeight: 1.2 }}>
                      {bank.title}
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', padding: '3px 10px', border: '1px solid var(--rule)' }}>
                        {bank.question_count} سؤال
                      </span>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', padding: '3px 10px', border: '1px solid var(--rule)', textTransform: 'uppercase' }}>
                        {bank.source_type}
                      </span>
                      {bank.source_file_url && (
                        <a href="#" target="_blank" rel="noreferrer"
                          onClick={event => openSource(event, bank.source_file_url)} style={{
                            display: 'flex', alignItems: 'center', gap: 4,
                            fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--navy)',
                            padding: '3px 10px', border: '1px solid var(--navy)',
                            textDecoration: 'none',
                          }}>
                          <FileText size={11} /> SOURCE
                        </a>
                      )}
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)', padding: '3px 10px', border: '1px solid var(--rule)' }}>
                        {bank.created_at ? new Date(bank.created_at).toLocaleDateString('ar-EG') : '—'}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {/* PRIMARY — host game */}
                    <button onClick={() => handleStartGame(bank)} style={{
                      padding: '15px 0',
                      border: 'none',
                      borderBottom: '3px solid color-mix(in srgb, var(--burgundy) 60%, black)',
                      background: 'var(--burgundy)',
                      color: '#F4F1EA',
                      fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 700,
                      letterSpacing: '0.18em', textTransform: 'uppercase',
                      cursor: 'pointer', transition: 'filter 120ms',
                    }}
                      onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.12)'}
                      onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
                    >▶ HOST GAME</button>

                    {/* SECONDARY row */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {/* VIEW / EDIT — ink fill, max contrast */}
                      <button onClick={async () => { try { setSelectedBank(await deckRepository.edit(bank.id)) } catch(error) { alert(error.message) } }} style={{
                        padding: '11px 0',
                        border: '1px solid var(--ink)',
                        background: 'var(--ink)',
                        fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700,
                        letterSpacing: '0.12em', textTransform: 'uppercase',
                        color: 'var(--paper)',
                        cursor: 'pointer', transition: 'opacity 120ms',
                      }}
                        onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
                        onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                      >VIEW / EDIT</button>

                      {/* DELETE — tinted alert, clearly destructive */}
                      <button onClick={() => handleDelete(bank.id)} disabled={deletingId === bank.id} style={{
                        padding: '11px 0',
                        border: '1px solid var(--alert)',
                        background: 'color-mix(in srgb, var(--alert) 14%, var(--paper))',
                        fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700,
                        letterSpacing: '0.12em', textTransform: 'uppercase',
                        color: 'var(--alert)',
                        cursor: deletingId === bank.id ? 'not-allowed' : 'pointer',
                        opacity: deletingId === bank.id ? 0.5 : 1,
                        transition: 'opacity 120ms',
                      }}>{deletingId === bank.id ? '…' : 'DELETE'}</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showUpload && (
        <UploadQuestionsModal onClose={() => setShowUpload(false)} onSuccess={fetchBanks} />
      )}
      {selectedBank && (
        <QuestionBankModal bank={selectedBank} onClose={() => setSelectedBank(null)} onUpdate={handleBankUpdate} />
      )}
    </div>
  )
}
