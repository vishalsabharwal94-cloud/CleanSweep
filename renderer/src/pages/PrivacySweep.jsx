import React, { useEffect, useState } from 'react'
import { useStore } from '../store/useStore.js'
import ProLock from '../components/ProLock.jsx'

export default function PrivacySweep() {
  const [status, setStatus] = useState([])
  const [loading, setLoading] = useState(true)
  const [fixing, setFixing] = useState(false)
  const addToast = useStore(s => s.addToast)

  const loadStatus = async () => {
    setLoading(true)
    try {
      const res = await window.cs.getPrivacyStatus()
      setStatus(res || [])
    } catch (e) {
      addToast('Failed to load privacy status', 'error')
    }
    setLoading(false)
  }

  useEffect(() => {
    loadStatus()
  }, [])

  const handleFix = async () => {
    setFixing(true)
    try {
      const res = await window.cs.fixPrivacy()
      if (res.success) {
        addToast('Privacy risks mitigated successfully', 'success')
        await loadStatus()
      } else {
        addToast('Failed to mitigate some risks. Ensure app is run as Administrator.', 'error')
      }
    } catch (e) {
      addToast('An error occurred.', 'error')
    }
    setFixing(false)
  }

  const exposedCount = status.filter(s => !s.isSafe).length

  return (
    <ProLock featureName="Privacy Sweep">
      <div className="page-container animate-fade-up">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div className="page-title">Privacy Sweep</div>
            <div className="page-desc">Identify and disable Windows telemetry, tracking, and targeted ads.</div>
          </div>
          <button className="btn btn-secondary" onClick={loadStatus} disabled={loading || fixing}>
            {loading ? 'Scanning...' : '🔄 Rescan'}
          </button>
        </div>

        <div className="bento-grid" style={{ gridTemplateColumns: '1fr 2fr' }}>
          <div className="card bento-item" style={{ background: exposedCount > 0 ? 'linear-gradient(135deg, rgba(255,176,32,0.1) 0%, rgba(10,13,20,0.8) 100%)' : 'linear-gradient(135deg, rgba(0,255,163,0.1) 0%, rgba(10,13,20,0.8) 100%)' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>
                Overall Status
              </div>
              <div style={{ fontSize: 48, marginBottom: 8 }}>{exposedCount > 0 ? '⚠️' : '🛡️'}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: exposedCount > 0 ? 'var(--warning)' : 'var(--success)', marginBottom: 8 }}>
                {exposedCount > 0 ? `${exposedCount} Risks Found` : 'Your PC is secure'}
              </div>
              <div style={{ color: 'var(--text-2)' }}>
                {exposedCount > 0 ? 'Your data is currently being collected and sent to Microsoft servers.' : 'All known telemetry and tracking endpoints are disabled.'}
              </div>
            </div>
            {exposedCount > 0 && (
              <div style={{ marginTop: 24 }}>
                <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleFix} disabled={fixing}>
                  {fixing ? 'Securing...' : 'Fix All Risks'}
                </button>
              </div>
            )}
          </div>

          <div className="card bento-item" style={{ padding: 0 }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600 }}>Privacy Risks</div>
            {loading ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-3)' }}>Scanning registry for tracking endpoints...</div>
            ) : (
              <div>
                {status.map((item, idx) => (
                  <div key={item.id} style={{ padding: '16px 20px', borderBottom: idx < status.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                    <div style={{ fontSize: 24, marginTop: 4 }}>{item.isSafe ? '✅' : '🔴'}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-1)' }}>{item.name}</div>
                        <div style={{ fontSize: 12, fontWeight: 700, padding: '4px 8px', borderRadius: 4, background: item.isSafe ? 'var(--success-dim)' : 'var(--danger-dim)', color: item.isSafe ? 'var(--success)' : 'var(--danger)' }}>
                          {item.isSafe ? 'SECURE' : 'EXPOSED'}
                        </div>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text-3)' }}>{item.description}</div>
                      
                      <div style={{ marginTop: 12, padding: 12, background: 'var(--bg-elevated)', borderRadius: 6, border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', minWidth: 60 }}>Solution:</span>
                          <span style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'monospace', wordBreak: 'break-all' }}>{item.solution || 'Registry tweak'}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', minWidth: 60 }}>Risk Level:</span>
                          <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: item.risk === 'Ok' ? 'var(--success-dim)' : 'var(--warning-dim)', color: item.risk === 'Ok' ? 'var(--success)' : 'var(--warning)', textTransform: 'uppercase' }}>
                            {item.risk || 'Unknown'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </ProLock>
  )
}
