import React, { useState, useEffect } from 'react'
import { useStore } from '../store/useStore.js'

export default function Settings() {
  const settings       = useStore(s => s.settings)
  const updateSetting  = useStore(s => s.updateSetting)
  const addToast       = useStore(s => s.addToast)

  const [apiKeyInput, setApiKeyInput] = useState(settings.aiApiKey || '')
  const [isVerifying, setIsVerifying] = useState(false)
  const [healthStatus, setHealthStatus] = useState(null)
  const [isRepairing, setIsRepairing] = useState(false)

  useEffect(() => {
    window.cs.runDiagnostics().then(res => setHealthStatus(res))
  }, [])

  useEffect(() => {
    if (settings.aiApiKey) setApiKeyInput(settings.aiApiKey)
  }, [settings.aiApiKey])

  async function save(key, value) {
    await updateSetting(key, value)
    addToast('Setting saved', 'success', 1800)
  }

  async function saveAndVerifyApiKey() {
    if (!apiKeyInput.trim()) {
      await updateSetting('aiApiKey', '')
      addToast('API Key cleared', 'success')
      return
    }
    
    setIsVerifying(true)
    try {
      const cleanKey = apiKeyInput.trim()
      const res = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { 'Authorization': `Bearer ${cleanKey}` }
      })
      
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error?.message || 'Invalid API Key')
      }
      
      await updateSetting('aiApiKey', cleanKey)
      addToast('✅ API Key verified and saved!', 'success')
    } catch(e) {
      addToast(`Verification failed: ${e.message}`, 'error')
    }
    setIsVerifying(false)
  }

  async function handleRepair() {
    setIsRepairing(true)
    const res = await window.cs.repairApp()
    if (res && res.repaired) {
      addToast('App successfully repaired itself!', 'success')
      setHealthStatus(res)
    } else {
      addToast('Repair attempted. Reboot may be required.', 'warning')
      setHealthStatus(res)
    }
    setIsRepairing(false)
  }

  return (
    <div className="page-container animate-fade-up" style={{ maxWidth: 680 }}>
      <div className="page-header">
        <div>
          <div className="page-title">Settings</div>
          <div className="page-sub">Configure CleanSweep behavior and preferences</div>
        </div>
      </div>

      {/* Delete Mode */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
          🗑️ Delete Mode
        </div>

        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
          {[
            {
              key: 'ask',
              icon: '❓',
              title: 'Ask Each Time',
              desc: 'Choose Recycle Bin or Permanent Delete before each cleanup operation',
              color: 'var(--accent)',
            },
            {
              key: 'recycle',
              icon: '♻️',
              title: 'Always Recycle Bin',
              desc: 'All files go to Recycle Bin first — safer, you can recover mistakes',
              color: 'var(--success)',
            },
            {
              key: 'permanent',
              icon: '🗑️',
              title: 'Always Permanent',
              desc: 'Files are deleted immediately without Recycle Bin — faster, more space',
              color: 'var(--danger)',
            },
            {
              key: 'auto',
              icon: '🤖',
              title: 'Smart Auto Mode',
              desc: `Automatically switches to permanent delete when disk space is below threshold`,
              color: 'var(--warning)',
            },
          ].map(opt => (
            <div
              key={opt.key}
              className="card"
              onClick={() => save('deleteMode', opt.key)}
              style={{
                background: settings.deleteMode === opt.key ? 'var(--bg-elevated)' : 'var(--bg-card)',
                borderColor: settings.deleteMode === opt.key ? opt.color : 'var(--border)',
                padding: '20px', cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ fontSize: 24, marginBottom: 12 }}>{opt.icon}</div>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4, color: settings.deleteMode === opt.key ? opt.color : 'var(--text-1)' }}>{opt.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text-3)', lineHeight: 1.4 }}>{opt.desc}</div>
              {settings.deleteMode === opt.key && (
                <div style={{ marginTop: 12 }}>
                  <span style={{ fontSize: 10, padding: '2px 6px', background: opt.color, color: opt.key === 'auto' ? '#000' : '#fff', borderRadius: 4, fontWeight: 700 }}>ACTIVE</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Auto-mode threshold */}
        {settings.deleteMode === 'auto' && (
          <div className="card" style={{ padding: '16px 20px', borderColor: 'rgba(245,166,35,0.3)', background: 'rgba(245,166,35,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--warning)', marginBottom: 2 }}>Low Space Threshold</div>
              <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
                Auto-permanent delete activates when free space drops below this level
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <input
                type="range" min="1" max="20" step="1"
                value={settings.lowSpaceThresholdGB || 5}
                onChange={e => save('lowSpaceThresholdGB', Number(e.target.value))}
                style={{ width: 120, accentColor: 'var(--warning)' }}
              />
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 14, fontWeight: 600, color: 'var(--warning)', minWidth: 48, textAlign: 'right' }}>
                {settings.lowSpaceThresholdGB || 5} GB
              </span>
            </div>
          </div>
        )}
      </div>

      {/* General Settings */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
          ⚙️ General
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          {[
            {
              key: 'scanOnStart',
              label: 'Scan on Launch',
              desc: 'Automatically run a system scan when CleanSweep starts',
            },
            {
              key: 'showHidden',
              label: 'Show Hidden Files',
              desc: 'Display hidden system files and folders in scan results',
            },
            {
              key: 'notifications',
              label: 'Desktop Notifications',
              desc: 'Show notifications when cleanup completes',
            },
          ].map((item, idx, arr) => (
            <div 
              key={item.key} 
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between', 
                padding: '16px 20px',
                borderBottom: idx < arr.length - 1 ? '1px solid var(--border)' : 'none'
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-1)', marginBottom: 2 }}>{item.label}</div>
                <div style={{ fontSize: 13, color: 'var(--text-2)' }}>{item.desc}</div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={!!settings[item.key]}
                  onChange={e => save(item.key, e.target.checked)}
                />
                <div className="toggle-track" />
                <div className="toggle-thumb" />
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* AI Integration */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
          🧠 AI Integration
        </div>
        <div className="card" style={{ padding: '20px' }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-1)', marginBottom: 8 }}>Groq API Key (Free)</div>
          <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 16 }}>
            Enable the incredibly fast AI Assistant powered by Llama 3! Get a free API key at <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>console.groq.com</a>.
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <input
              type="password"
              placeholder="gsk_..."
              value={apiKeyInput}
              onChange={e => setApiKeyInput(e.target.value)}
              disabled={isVerifying}
              style={{ 
                flex: 1, maxWidth: 400, padding: '10px 14px', 
                background: 'var(--bg-elevated)', border: '1px solid var(--border)', 
                color: 'var(--text-1)', borderRadius: 8, fontFamily: 'JetBrains Mono, monospace', fontSize: 13
              }}
            />
            <button 
              className="btn btn-primary" 
              onClick={saveAndVerifyApiKey} 
              disabled={isVerifying || apiKeyInput === settings.aiApiKey}
            >
              {isVerifying ? <><div className="spinner" /> Verifying…</> : 'Save & Verify'}
            </button>
          </div>
        </div>
      </div>

      {/* App Health & Diagnostics */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
          🩺 App Health & Diagnostics
        </div>
        <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {!healthStatus ? (
            <div style={{ color: 'var(--text-2)', fontSize: 13 }}>Running self-diagnostics...</div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: healthStatus.status === 'healthy' ? 'var(--success)' : healthStatus.status === 'critical' ? 'var(--danger)' : 'var(--warning)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    {healthStatus.status === 'healthy' ? '✅ System Healthy' : '⚠️ Issues Detected'}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 4 }}>
                    {healthStatus.status === 'healthy' ? 'All background engines and scripts are running perfectly.' : 'CleanSweep detected an issue with the local execution environment.'}
                  </div>
                </div>
                {healthStatus.status !== 'healthy' && (
                  <button 
                    className="btn btn-primary" 
                    onClick={handleRepair} 
                    disabled={isRepairing}
                    style={{ background: 'var(--danger)', color: '#fff', border: 'none' }}
                  >
                    {isRepairing ? 'Repairing...' : 'Fix App Automatically'}
                  </button>
                )}
              </div>
              
              {healthStatus.issues && healthStatus.issues.length > 0 && (
                <div style={{ background: 'var(--bg-dark)', padding: 12, borderRadius: 8 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8, textTransform: 'uppercase' }}>Diagnostic Logs</div>
                  {healthStatus.issues.map((issue, idx) => (
                    <div key={idx} style={{ fontSize: 13, color: 'var(--danger)', marginBottom: 4, fontFamily: 'JetBrains Mono, monospace' }}>
                      • {issue}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* About */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
          ℹ️ About
        </div>
        <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, padding: '20px' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 4 }}>Version</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-1)', fontFamily: 'JetBrains Mono, monospace' }}>v1.0.0 (Smart Optimizer Edition)</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 4 }}>License</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-1)' }}>Proprietary</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 4 }}>Developer</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--accent)' }}>Sabar Technology</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 4 }}>Engine</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-1)' }}>Electron / React / PowerShell</div>
          </div>
        </div>
      </div>
    </div>
  )
}
