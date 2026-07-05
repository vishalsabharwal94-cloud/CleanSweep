import React, { useState, useEffect } from 'react'
import { useStore } from '../store/useStore.js'

const IMPACT_LABELS = {
  high: { label: 'High Impact', color: 'danger' },
  medium: { label: 'Medium Impact', color: 'warning' },
  low: { label: 'Low Impact', color: 'success' },
}

// Estimate boot impact by common program names
function getImpact(item) {
  const name = (item.name || '').toLowerCase()
  const highImpact = ['teams', 'onedrive', 'discord', 'spotify', 'zoom', 'slack', 'skype', 'adobe', 'nvidia', 'steam', 'epic']
  const lowImpact  = ['security', 'antivirus', 'defender', 'realtek', 'intel']
  if (highImpact.some(k => name.includes(k))) return 'high'
  if (lowImpact.some(k => name.includes(k))) return 'low'
  return 'medium'
}

export default function StartupManager() {
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(false)
  const [toggling, setToggling] = useState(null)
  const addToast = useStore(s => s.addToast)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const list = await window.cs.getStartupItems()
      setItems((list || []).map(i => ({ ...i, impact: getImpact(i) })))
    } catch (e) { addToast('Failed to load startup items', 'error') }
    setLoading(false)
  }

  async function toggleItem(item) {
    setToggling(item.name)
    try {
      const res = await window.cs.toggleStartup({
        name: item.name,
        location: item.location,
        enabled: !item.enabled,
      })
      if (res?.success) {
        setItems(prev => prev.map(i =>
          i.name === item.name ? { ...i, enabled: !i.enabled } : i
        ))
        addToast(
          `${!item.enabled ? 'Enabled' : 'Disabled'} "${item.name}"`,
          !item.enabled ? 'success' : 'info'
        )
      } else {
        addToast('Failed to toggle: ' + (res?.error || 'Unknown error'), 'error')
      }
    } catch (e) { addToast('Toggle failed: ' + e.message, 'error') }
    setToggling(null)
  }

  const enabled  = items.filter(i => i.enabled)
  const disabled = items.filter(i => !i.enabled)
  const highCount = items.filter(i => i.enabled && i.impact === 'high').length

  return (
    <div className="page-container animate-fade-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">Startup Manager</div>
          <div className="page-sub">
            {items.length} startup programs · {highCount} high-impact items running at boot
          </div>
        </div>
        <button className="btn" style={{ background: 'transparent', border: '1px solid var(--border)' }} onClick={load} disabled={loading}>
          {loading ? <><div className="spinner" /> Loading…</> : '🔄 Refresh'}
        </button>
      </div>

      {/* Stats */}
      {!loading && items.length > 0 && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 24 }}>
          {[
            { label: 'Enabled at Boot', value: enabled.length, color: 'var(--danger)', icon: '🟢' },
            { label: 'Disabled', value: disabled.length, color: 'var(--success)', icon: '⭕' },
            { label: 'High Boot Impact', value: highCount, color: 'var(--warning)', icon: '⚠️' },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ fontSize: 24 }}>{s.icon}</div>
              </div>
              <div style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-1)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <div className="spinner" style={{ margin: '0 auto 16px', width: 24, height: 24, borderTopColor: 'var(--accent)' }} />
          <div style={{ color: 'var(--text-2)', fontSize: 13 }}>Reading startup registry…</div>
        </div>
      ) : items.length === 0 ? (
        <div className="card" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🚀</div>
          <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-1)', marginBottom: 4 }}>No startup items found</div>
          <div style={{ fontSize: 13, color: 'var(--text-2)' }}>Your system has no programs configured to run at startup</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {/* Enabled items */}
          {enabled.length > 0 && (
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
                Enabled at Boot ({enabled.length})
              </div>
              <div className="table-container">
                {enabled.map(item => (
                  <StartupItem
                    key={item.name + item.location}
                    item={item}
                    toggling={toggling === item.name}
                    onToggle={() => toggleItem(item)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Disabled items */}
          {disabled.length > 0 && (
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
                Disabled ({disabled.length})
              </div>
              <div className="table-container" style={{ opacity: 0.7 }}>
                {disabled.map(item => (
                  <StartupItem
                    key={item.name + item.location}
                    item={item}
                    toggling={toggling === item.name}
                    onToggle={() => toggleItem(item)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function StartupItem({ item, toggling, onToggle }) {
  const impact = IMPACT_LABELS[item.impact] || IMPACT_LABELS.medium
  return (
    <div className="table-row" style={{ display: 'flex', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
      <div style={{ fontSize: 24, marginRight: 16 }}>
        {item.type === 'shortcut' ? '🔗' : '⚙️'}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-1)', marginBottom: 4 }}>
          {item.name}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'JetBrains Mono, monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: 8 }}>
          {item.command}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 10, padding: '2px 6px', background: `var(--${impact.color})`, color: impact.color === 'warning' ? '#000' : '#fff', borderRadius: 4, fontWeight: 700 }}>
            {impact.label.toUpperCase()}
          </span>
          <span style={{ fontSize: 10, padding: '2px 6px', background: 'var(--bg-elevated)', color: 'var(--text-2)', borderRadius: 4, fontWeight: 600, border: '1px solid var(--border)' }}>
            {item.location}
          </span>
        </div>
      </div>
      <div style={{ marginLeft: 16 }}>
        {toggling ? (
          <div className="spinner" style={{ width: 20, height: 20 }} />
        ) : (
          <button 
            className="btn" 
            style={{ 
              padding: '6px 12px', fontSize: 12, 
              background: item.enabled ? 'rgba(255, 71, 87, 0.1)' : 'rgba(46, 213, 115, 0.1)', 
              color: item.enabled ? 'var(--danger)' : 'var(--success)',
              border: `1px solid ${item.enabled ? 'var(--danger)' : 'var(--success)'}`
            }} 
            onClick={onToggle}
          >
            {item.enabled ? 'Disable' : 'Enable'}
          </button>
        )}
      </div>
    </div>
  )
}
