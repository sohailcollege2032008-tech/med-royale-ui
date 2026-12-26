import { ownerRepository } from '../../repositories/ownerRepository'
import React, { useState, useEffect } from 'react'
import { useAuthStore } from '../../stores/authStore'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

export default function OwnerDashboard() {
  const [hosts, setHosts] = useState([])
  const [emailInput, setEmailInput] = useState('')
  const [loading, setLoading] = useState(true)

  const handleSignOut = () => useAuthStore.getState().signOut()

  useEffect(() => { fetchHosts() }, [])

  const fetchHosts=async()=>{setLoading(true);try{setHosts(await ownerRepository.hosts())}catch(error){alert(error.message)}finally{setLoading(false)}}

  const handleAddHost=async e=>{e.preventDefault();if(!emailInput.trim())return;try{const resolved=await ownerRepository.resolveHost(emailInput.trim().toLowerCase());await ownerRepository.setHost(resolved.profile_id,true);setEmailInput('');await fetchHosts()}catch(error){alert(error.message)}}

  const handleToggleHost=async(id,currentStatus)=>{if(currentStatus&&!window.confirm('Deactivate this host?'))return;try{const row=hosts.find(h=>h.id===id);await ownerRepository.setHost(row.profile_id,!currentStatus);await fetchHosts()}catch(error){alert(error.message)}}

  return (
    <div className="paper-grain" style={{
      minHeight: '100svh', background: 'var(--paper)', color: 'var(--ink)', paddingBottom: 64,
    }}>
      <div className="mr-container" style={{ maxWidth: 940 }}>

        {/* Masthead — responsive wrap eliminates mobile overflow */}
        <header className="mr-host-header" style={{
          padding: '24px 0 18px', borderBottom: '3px double var(--rule-strong)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none" style={{ flexShrink: 0 }}>
              <circle cx="18" cy="18" r="17" stroke="var(--ink)" strokeWidth="1.5" fill="none" />
              <text x="18" y="23" textAnchor="middle"
                style={{ fontFamily: 'var(--serif)', fontSize: 13, fontWeight: 500, fill: 'var(--ink)' }}>MR</text>
            </svg>
            <div style={{ width: 1, height: 26, background: 'var(--rule)' }} />
            <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 'clamp(22px, 4vw, 28px)', margin: 0, letterSpacing: '-0.015em' }}>
              Owner Dashboard
            </h1>
          </div>

          <nav style={{ display: 'flex', alignItems: 'center', gap: '10px 14px', flexWrap: 'wrap' }}>
            <Link to="/owner/analytics" className="folio" style={{
              color: 'var(--burgundy)', borderBottom: '1px solid var(--burgundy)',
              textDecoration: 'none', paddingBottom: 2,
            }}>
              ANALYTICS
            </Link>
            <Link to="/owner/logs" className="folio" style={{
              color: 'var(--gold)', borderBottom: '1px solid var(--gold)',
              textDecoration: 'none', paddingBottom: 2,
            }}>
              ACTIVITY LOGS
            </Link>
            <Link to="/host/dashboard" className="folio" style={{
              color: 'var(--navy)', borderBottom: '1px solid var(--navy)',
              textDecoration: 'none', paddingBottom: 2,
            }}>
              HOST DASHBOARD
            </Link>
            <button onClick={handleSignOut} className="folio" style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--alert)', borderBottom: '1px solid var(--alert)',
              padding: '0 0 2px',
            }}>
              SIGN OUT
            </button>
          </nav>
        </header>

        <main style={{ paddingTop: 32, display: 'flex', flexDirection: 'column', gap: 36 }}>

          {/* Add New Host */}
          <section>
            <div style={{
              display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
              borderBottom: '2px solid var(--ink)', paddingBottom: 10, marginBottom: 16,
            }}>
              <h2 style={{ fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 22, margin: 0, letterSpacing: '-0.01em' }}>
                Add New Host
              </h2>
            </div>
            <form onSubmit={handleAddHost} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <input
                type="email"
                placeholder="Host email address…"
                value={emailInput}
                onChange={e => setEmailInput(e.target.value)}
                required
                style={{
                  flex: '1 1 220px', minWidth: 0, minHeight: 44,
                  fontFamily: 'var(--mono)', fontSize: 13,
                  padding: '10px 14px', background: 'var(--paper-2)',
                  border: '1px solid var(--rule)', borderBottom: '2px solid var(--ink)',
                  borderRadius: 'var(--r-sm)', color: 'var(--ink)', outline: 'none',
                }}
              />
              <button type="submit" className="btn btn-solid" style={{ flex: '0 0 auto', minWidth: 120 }}>
                Add Host
              </button>
            </form>
          </section>

          {/* Hosts table */}
          <section>
            <div style={{
              display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
              borderBottom: '2px solid var(--ink)', paddingBottom: 10,
            }}>
              <h2 style={{ fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 22, margin: 0, letterSpacing: '-0.01em' }}>
                Authorized Hosts
              </h2>
              <span className="folio" style={{ color: 'var(--ink-3)' }}>{hosts.length} HOSTS</span>
            </div>

            {loading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '32px 0', color: 'var(--ink-3)' }}>
                <Loader2 size={16} className="animate-spin" />
                <span className="folio">LOADING…</span>
              </div>
            ) : hosts.length === 0 ? (
              <p style={{ padding: '32px 0', fontFamily: 'var(--serif)', fontStyle: 'italic', color: 'var(--ink-3)', fontSize: 16 }}>
                No hosts added yet.
              </p>
            ) : (
              <>
                {/* Mobile stacked cards — zero inner scroll needed */}
                <div className="mr-owner-cards">
                  {hosts.map(host => (
                    <div key={host.id} style={{
                      padding: '14px 0', borderBottom: '1px solid var(--rule)',
                      display: 'flex', flexDirection: 'column', gap: 10,
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                        <span style={{ fontFamily: 'var(--mono)', fontSize: 12.5, color: 'var(--ink-2)', wordBreak: 'break-all' }}>
                          {host.email || host.display_name || 'Email unavailable'}
                        </span>
                        <span className={host.is_active ? 'tag tag-success' : 'tag tag-ghost'} style={{ fontSize: 9.5, padding: '3px 8px', fontFamily: 'var(--mono)' }}>
                          {host.is_active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </div>
                      <button
                        onClick={() => handleToggleHost(host.id, host.is_active)}
                        className="folio"
                        style={{
                          alignSelf: 'flex-start',
                          background: 'none', cursor: 'pointer',
                          border: `1px solid ${host.is_active ? 'var(--alert)' : 'var(--success)'}`,
                          color: host.is_active ? 'var(--alert)' : 'var(--success)',
                          padding: '6px 14px', borderRadius: 'var(--r-xs)', fontSize: 10, letterSpacing: '0.08em',
                          minHeight: 36,
                        }}
                      >
                        {host.is_active ? 'REMOVE' : 'REACTIVATE'}
                      </button>
                    </div>
                  ))}
                </div>

                {/* Desktop / Tablet table */}
                <div className="mr-owner-table-wrap mr-table-scroll">
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--rule)' }}>
                        {['Email', 'Status', ''].map(h => (
                          <th key={h} className="folio" style={{
                            padding: '10px 8px', textAlign: h === '' ? 'right' : 'left',
                            color: 'var(--ink-3)', letterSpacing: '0.1em',
                            fontWeight: 400,
                          }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {hosts.map(host => (
                        <tr key={host.id} style={{ borderBottom: '1px solid var(--rule)' }}>
                          <td style={{ padding: '14px 8px', fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--ink-2)', wordBreak: 'break-word' }}>
                            {host.email || host.display_name || 'Email unavailable'}
                          </td>
                          <td style={{ padding: '14px 8px', whiteSpace: 'nowrap' }}>
                            <span className={host.is_active ? 'tag tag-success' : 'tag tag-ghost'} style={{ fontSize: 10, padding: '3px 8px', fontFamily: 'var(--mono)' }}>
                              {host.is_active ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          </td>
                          <td style={{ padding: '14px 8px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              onClick={() => handleToggleHost(host.id, host.is_active)}
                              className="folio"
                              style={{
                                background: 'none', cursor: 'pointer',
                                border: `1px solid ${host.is_active ? 'var(--alert)' : 'var(--success)'}`,
                                color: host.is_active ? 'var(--alert)' : 'var(--success)',
                                padding: '6px 12px', borderRadius: 'var(--r-xs)', fontSize: 10, letterSpacing: '0.08em',
                                minHeight: 34,
                              }}
                            >
                              {host.is_active ? 'REMOVE' : 'REACTIVATE'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}
