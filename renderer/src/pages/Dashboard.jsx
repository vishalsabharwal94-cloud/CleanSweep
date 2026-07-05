import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, fmtBytes, diskPct } from '../store/useStore.js'

export default function Dashboard() {
  const navigate = useNavigate()
  const systemInfo     = useStore(s => s.systemInfo)
  const diskFree       = useStore(s => s.diskFree)
  const diskTotal      = useStore(s => s.diskTotal)
  const tempCategories = useStore(s => s.tempCategories)
  const startupItems   = useStore(s => s.startupItems)
  const registryIssues = useStore(s => s.registryIssues)
  const recommendations= useStore(s => s.recommendations)
  const recsLoading    = useStore(s => s.recsLoading)
  
  const boostModeEnabled = useStore(s => s.boostModeEnabled)
  const boostedAppName   = useStore(s => s.boostedAppName)
  const throttledApps    = useStore(s => s.throttledApps)
  const setBoostMode     = useStore(s => s.setBoostMode)
  const [boostLoading, setBoostLoading] = React.useState(false)
  const [boostModalOpen, setBoostModalOpen] = React.useState(false)
  const [analyzing, setAnalyzing] = React.useState(false)

  const loadSystemInfo     = useStore(s => s.loadSystemInfo)
  const loadTempFiles      = useStore(s => s.loadTempFiles)
  const loadStartupItems   = useStore(s => s.loadStartupItems)
  const loadRegistry       = useStore(s => s.loadRegistry)
  const loadRecommendations= useStore(s => s.loadRecommendations)

  const tempBytes = tempCategories.reduce((s, c) => s + (c.bytes || 0), 0)
  const pct = diskPct(diskFree, diskTotal)

  useEffect(() => {
    const run = async () => {
      await Promise.all([loadTempFiles(), loadStartupItems(), loadRegistry()])
      await loadRecommendations()
    }
    run()

    const cleanup = window.cs.on('boost:auto-reverted', () => {
      setBoostMode(false, null)
    })
    return cleanup
  }, [])

  const handleBoostToggle = async () => {
    setBoostLoading(true)
    try {
      const res = await window.cs.toggleBoostMode(!boostModeEnabled)
      if (res && res.success) {
        setBoostMode(!boostModeEnabled, !boostModeEnabled ? res.boostedProcessName : null, !boostModeEnabled ? (res.throttledApps || []) : [])
      } else {
        alert(`Boost Mode Failed: ${res?.error || 'Unknown error'}`)
      }
    } catch (e) {
      console.error(e)
      alert(`Boost Mode Error: ${e.message}`)
    }
    setBoostLoading(false)
  }

  const recPriorityColor = { critical: 'danger', high: 'warning', medium: 'accent', low: 'success', info: 'success' }
  const recNavMap = { 'disk-analyzer': '/disk', 'deep-cleaner': '/cleaner', 'uninstaller': '/uninstaller', 'startup': '/startup', 'registry': '/uninstaller' }

  return (
    <div className="page-container animate-fade-up">
      {/* Page Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div className="page-title">Health Check</div>
          <div className="page-sub" style={{ color: 'var(--text-2)' }}>
            {systemInfo?.cpuModel ? `${systemInfo.cpuModel.split('@')[0].trim()} · ` : ''}
            {systemInfo?.memTotal ? `${fmtBytes(systemInfo.memTotal)} RAM · ` : ''}
            {systemInfo?.osName || 'Windows'}
          </div>
        </div>
        <button
          className="btn btn-primary"
          disabled={analyzing}
          onClick={async () => {
            setAnalyzing(true)
            try {
              await Promise.all([loadSystemInfo(), loadTempFiles(), loadStartupItems(), loadRegistry()])
              await loadRecommendations()
            } catch(e) {
              console.error("Analysis failed", e)
            } finally {
              setAnalyzing(false)
            }
          }}
        >
          {analyzing ? <><div className="spinner" /> Analyzing...</> : '🔄 Analyze PC'}
        </button>
      </div>

      {/* Boost Mode Banner */}
      <div className="card" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: boostModeEnabled ? 'linear-gradient(135deg, rgba(0,229,255,0.1) 0%, rgba(78,84,200,0.1) 100%)' : 'var(--bg-card)', border: boostModeEnabled ? '1px solid var(--accent)' : '1px solid var(--border)', transition: 'all 0.3s' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 32 }}>🚀</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: boostModeEnabled ? 'var(--accent)' : 'var(--text-1)' }}>AI Performance Boost</div>
            <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 4 }}>
              {boostModeEnabled 
                ? `Currently boosting: ${boostedAppName || 'Active Process'}. Background apps throttled.` 
                : 'Click when gaming or editing to instantly prioritize performance.'}
            </div>
          </div>
        </div>
        <button 
          onClick={() => setBoostModalOpen(true)}
          style={{ 
            background: boostModeEnabled ? 'transparent' : 'var(--accent)', 
            border: boostModeEnabled ? '1px solid var(--accent)' : 'none', 
            color: boostModeEnabled ? 'var(--accent)' : '#000', 
            padding: '10px 24px', borderRadius: 8, fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s', whiteSpace: 'nowrap'
          }}
        >
          {boostModeEnabled ? 'MANAGE BOOST' : 'OPEN BOOST MODE'}
        </button>
      </div>

      {/* Boost Modal */}
      {boostModalOpen && (
        <div 
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s ease' }}
          onClick={() => setBoostModalOpen(false)}
        >
          <div 
            className="card" 
            style={{ width: 420, padding: 32, textAlign: 'center', position: 'relative', border: boostModeEnabled ? '1px solid var(--accent)' : '1px solid var(--border)', background: 'var(--bg-panel)', boxShadow: boostModeEnabled ? '0 0 40px rgba(0, 229, 255, 0.2)' : '0 8px 32px rgba(0,0,0,0.5)', transition: 'all 0.3s' }}
            onClick={e => e.stopPropagation()}
          >
            <button onClick={() => setBoostModalOpen(false)} style={{ position: 'absolute', top: 16, right: 16, background: 'transparent', border: 'none', color: 'var(--text-2)', fontSize: 24, cursor: 'pointer' }}>×</button>
            <div 
              style={{ 
                marginBottom: 24, 
                display: 'flex', 
                justifyContent: 'center',
                filter: boostModeEnabled ? 'drop-shadow(0 0 20px var(--accent))' : 'grayscale(100%)', 
                transition: 'all 0.3s' 
              }}
            >
              <svg 
                width="84" height="84" viewBox="0 0 24 24" fill="none" stroke={boostModeEnabled ? 'var(--accent)' : 'var(--text-3)'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" 
                style={{ 
                  animation: boostLoading ? 'spin 0.2s linear infinite' : boostModeEnabled ? 'spin 1.5s linear infinite' : 'none',
                  transformOrigin: 'center'
                }}
              >
                <path d="M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412Z" />
                <circle cx="12" cy="12" r="2" />
              </svg>
            </div>
            
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-1)', marginBottom: 8 }}>AI Performance Boost</div>
            <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 24, lineHeight: 1.5 }}>
              {boostModeEnabled 
                ? `System is running at maximum capacity! Currently prioritizing ${boostedAppName || 'the active foreground application'}. All non-essential background processes have been throttled to save CPU cycles.` 
                : 'Instantly allocate maximum CPU power to your heavy games or video editing software. Background apps will be safely throttled.'}
            </div>

            {boostModeEnabled && (
              <div style={{ marginBottom: 24, padding: 16, background: 'var(--bg-card-hover)', borderRadius: 12, textAlign: 'left' }}>
                <h4 style={{ fontSize: 14, color: 'var(--primary)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  Power Analysis Report
                </h4>
                <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 8 }}>
                  <strong>{boostedAppName || 'System'}</strong> is receiving maximum CPU priority.
                </p>
                {throttledApps && throttledApps.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>Throttled Background Apps</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {throttledApps.map(app => (
                        <div key={app.Name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-2)', background: 'var(--bg-dark)', padding: '6px 12px', borderRadius: 6 }}>
                          <span>{app.Name}</span>
                          <span style={{ color: 'var(--accent)' }}>{(app.TotalRAM / (1024 * 1024)).toFixed(1)} MB</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button 
              onClick={handleBoostToggle}
              disabled={boostLoading}
              style={{ 
                width: '100%',
                padding: '16px',
                borderRadius: 12,
                fontSize: 16,
                fontWeight: 800,
                cursor: boostLoading ? 'wait' : 'pointer',
                background: boostModeEnabled ? 'var(--bg-hover)' : 'var(--accent)',
                color: boostModeEnabled ? 'var(--danger)' : '#000',
                border: boostModeEnabled ? '1px solid var(--danger)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              {boostLoading ? 'WAITING...' : boostModeEnabled ? 'TURN OFF BOOST MODE' : 'ACTIVATE BOOST MODE'}
            </button>
            
            {boostModeEnabled && (
              <div style={{ marginTop: 16, fontSize: 12, color: 'var(--success)', fontWeight: 600 }}>
                ● Auto-Revert is active. Boost will disable when game closes.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bento-grid">
        {/* PC Status Bento */}
        <div className="card bento-item" style={{ gridColumn: 'span 2' }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>
              AI Status
            </div>
            <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--text-1)', marginBottom: 8 }}>
              {recsLoading ? 'Analyzing System...' : recommendations.length === 0 ? 'Your PC feels under the weather' : 'Action Required'}
            </div>
            <div style={{ color: 'var(--text-2)' }}>
              {recommendations.length} optimization{recommendations.length !== 1 ? 's' : ''} found by the Smart Engine.
            </div>
          </div>
          <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
            <button className="btn btn-primary" onClick={() => navigate('/cleaner')}>Make it Better</button>
            <button className="btn btn-secondary" onClick={() => navigate('/startup')}>Boost Speed</button>
          </div>
        </div>

        {/* Disk Space Bento */}
        <div className="card bento-item" onClick={() => navigate('/disk')} style={{ cursor: 'pointer' }}>
          <div>
            <div style={{ fontSize: 24, marginBottom: 12 }}>💾</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: pct > 90 ? 'var(--danger)' : pct > 75 ? 'var(--warning)' : 'var(--text-1)' }}>
              {fmtBytes(diskFree)}
            </div>
            <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 4 }}>Free Disk Space</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{pct}% of {fmtBytes(diskTotal)} used</div>
          </div>
          <div className="progress-track" style={{ marginTop: 16 }}>
            <div className={`progress-fill ${pct > 90 ? 'crit' : pct > 75 ? 'warn' : ''}`} style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
        </div>

        {/* Junk Files Bento */}
        <div className="card bento-item" onClick={() => navigate('/cleaner')} style={{ cursor: 'pointer' }}>
          <div>
            <div style={{ fontSize: 24, marginBottom: 12 }}>🧹</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent)' }}>{fmtBytes(tempBytes)}</div>
            <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 4 }}>Junk Files</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Cache, logs, & temp data</div>
          </div>
        </div>
      </div>

      {/* Recommendations List */}
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12, marginTop: 16 }}>
        Insights
      </div>
      <div className="card" style={{ padding: '0' }}>
        {recsLoading ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-2)' }}>Analyzing...</div>
        ) : recommendations.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-2)' }}>No issues found! Your PC is optimized.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {recommendations.map((rec, idx) => (
              <div
                key={rec.id}
                style={{ 
                  padding: '16px 20px', 
                  display: 'flex', 
                  alignItems: 'flex-start', 
                  gap: 16,
                  cursor: rec.action ? 'pointer' : 'default',
                  borderBottom: idx < recommendations.length - 1 ? '1px solid var(--border)' : 'none',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={e => { if(rec.action) e.currentTarget.style.background = 'var(--bg-hover)' }}
                onMouseLeave={e => { if(rec.action) e.currentTarget.style.background = 'transparent' }}
                onClick={() => rec.action && navigate(recNavMap[rec.action] || '/')}
              >
                <span style={{ fontSize: 24, flexShrink: 0 }}>{rec.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-1)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                    {rec.title}
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12, background: `var(--${recPriorityColor[rec.priority]}-dim)`, color: `var(--${recPriorityColor[rec.priority]})`, fontWeight: 600 }}>
                      {rec.priority.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.4 }}>{rec.description}</div>
                </div>
                {rec.action && <span style={{ color: 'var(--accent)', alignSelf: 'center', fontWeight: 600 }}>Resolve →</span>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
