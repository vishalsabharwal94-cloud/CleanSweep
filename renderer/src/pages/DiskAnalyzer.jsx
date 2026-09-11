import React, { useState, useEffect } from 'react'
import { fmtBytes } from '../store/useStore.js'
import { useStore } from '../store/useStore.js'
import PermissionModal from '../components/PermissionModal'

const BAR_COLORS = [
  '#0fbcf9','#2ed573','#f5a623','#ff4757','#a78bfa',
  '#ff6b9d','#ffd32a','#0fbcf9','#ff5e57','#3ae374'
]

export default function DiskAnalyzer() {
  const [items, setItems]     = useState([])
  const [path, setPath]       = useState('C:\\')
  const [crumbs, setCrumbs]   = useState(['C:\\'])
  const [loading, setLoading] = useState(false)
  const [scanned, setScanned] = useState(false)
  const [progress, setProgress] = useState(null)
  const [needsAdmin, setNeedsAdmin] = useState(false)

  const addToast = useStore(s => s.addToast)
  const diskTotal = useStore(s => s.diskTotal)

  React.useEffect(() => {
    const removeListener = window.cs.on('disk:progress', (data) => {
      setProgress(data)
    })
    return () => removeListener()
  }, [])

  async function scan(scanPath) {
    setLoading(true)
    setScanned(false)
    setProgress(null)
    try {
      const result = await window.cs.analyzeDisk(scanPath)
      const sorted = (result || []).sort((a, b) => (b.bytes || 0) - (a.bytes || 0))
      setItems(sorted)
      setScanned(true)
    } catch (e) {
      addToast('Disk scan failed: ' + e.message, 'error')
    }
    setLoading(false)
    setProgress(null)
  }

  function drillDown(item) {
    if (!item.isDirectory) return
    const newPath = item.path
    setPath(newPath)
    setCrumbs(prev => [...prev, item.name])
    scan(newPath)
  }

  function goBack(idx) {
    const newCrumbs = crumbs.slice(0, idx + 1)
    const newPath = idx === 0 ? 'C:\\' : buildPath(newCrumbs)
    setCrumbs(newCrumbs)
    setPath(newPath)
    scan(newPath)
  }

  function buildPath(crumbArr) {
    if (crumbArr.length <= 1) return 'C:\\'
    return crumbArr.slice(1).reduce((p, c) => p + '\\' + c, 'C:')
  }

  async function handleTrash(itemPath) {
    if (window.confirm(`Are you sure you want to move this to the Recycle Bin?\n${itemPath}`)) {
      const res = await window.cs.trashItem(itemPath)
      if (res && res.success) {
        addToast('Moved to Recycle Bin', 'success')
        scan(path)
      } else {
        addToast('Failed to trash item', 'error')
      }
    }
  }

  async function handleDelete(itemPath) {
    if (window.confirm(`WARNING: This will permanently delete the item. It cannot be recovered.\nAre you sure you want to delete:\n${itemPath}`)) {
      const res = await window.cs.deleteItem(itemPath)
      if (res && res.success) {
        addToast('Permanently deleted', 'success')
        scan(path)
      } else {
        addToast('Failed to delete item', 'error')
      }
    }
  }

  const totalScanned = items.reduce((s, i) => s + (i.bytes || 0), 0)
  const maxBytes = items[0]?.bytes || 1

  return (
    <div className="page-container animate-fade-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">Disk Analyzer</div>
          <div className="page-sub">
            {scanned
              ? `${items.length} items · ${fmtBytes(totalScanned)} mapped`
              : 'Click Scan to analyze your disk usage'}
          </div>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => { setCrumbs(['C:\\']); setPath('C:\\'); scan('C:\\') }}
          disabled={loading}
        >
          {loading ? <><div className="spinner" /> Scanning…</> : '🔍 Scan C: Drive'}
        </button>
      </div>

      {/* Breadcrumb */}
      {crumbs.length > 0 && (
        <div className="card" style={{ padding: '12px 20px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', background: 'var(--bg-hover)' }}>
          {crumbs.map((c, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  color: i === crumbs.length - 1 ? 'var(--text-1)' : 'var(--accent)',
                  fontFamily: 'JetBrains Mono, monospace', fontSize: 13,
                  cursor: i < crumbs.length - 1 ? 'pointer' : 'default',
                  fontWeight: i === crumbs.length - 1 ? 600 : 400,
                  transition: 'color 0.2s',
                }}
                onMouseEnter={e => i < crumbs.length - 1 && (e.currentTarget.style.color = '#fff')}
                onMouseLeave={e => i < crumbs.length - 1 && (e.currentTarget.style.color = 'var(--accent)')}
                onClick={() => i < crumbs.length - 1 && goBack(i)}
              >
                {c}
              </span>
              {i < crumbs.length - 1 && <span style={{ color: 'var(--text-3)', fontSize: 13 }}>/</span>}
            </span>
          ))}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <div className="spinner" style={{ margin: '0 auto 16px', width: 24, height: 24, borderTopColor: 'var(--accent)' }} />
          <div style={{ color: 'var(--text-2)', fontSize: 13 }}>Analyzing directory structure…</div>
        </div>
      ) : scanned && items.length === 0 ? (
        <div className="card" style={{ padding: '40px 20px', textAlign: 'center' }}>
          <div style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16 }}>This folder is empty or access is denied.</div>
          <button className="btn btn-primary" onClick={async () => {
            const admin = await window.cs.isAdmin()
            if (!admin) setNeedsAdmin(true)
            else addToast('You already have Admin rights. Folder is truly empty.', 'info')
          }}>
            🛡️ Grant Admin Permissions to Scan
          </button>
        </div>
      ) : scanned && (
        <div className="table-container">
          <div className="table-header" style={{ display: 'grid', gridTemplateColumns: '40px 2fr 2fr 1fr 120px', padding: '12px 20px', gap: 10 }}>
            <div />
            <div>NAME</div>
            <div>USAGE</div>
            <div style={{ textAlign: 'right' }}>SIZE</div>
            <div style={{ textAlign: 'center' }}>ACTIONS</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {items.map((item, i) => {
              const pct = ((item.bytes / totalScanned) * 100).toFixed(1)
              const barPct = (item.bytes / maxBytes) * 100
              const color = BAR_COLORS[i % BAR_COLORS.length]
              
              return (
                <div
                  key={item.path}
                  className="table-row"
                  onClick={() => drillDown(item)}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '40px 2fr 2fr 1fr 120px',
                    gap: 10,
                    alignItems: 'center',
                    padding: '12px 20px',
                    borderBottom: '1px solid var(--border)',
                    cursor: item.isDirectory ? 'pointer' : 'default',
                  }}
                >
                  <div style={{ fontSize: 18 }}>{item.isDirectory ? '📁' : '📄'}</div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.name}
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ flex: 1, height: 6, background: 'var(--bg-hover)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ width: `${Math.max(barPct, 1)}%`, height: '100%', background: color, borderRadius: 3 }} />
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)', width: 40, textAlign: 'right' }}>{pct}%</div>
                  </div>

                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-1)', textAlign: 'right', fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmtBytes(item.bytes || 0)}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                    <button 
                      className="btn" 
                      style={{ padding: '4px 8px', fontSize: 14, minWidth: 'unset', background: 'transparent' }} 
                      onClick={(e) => { e.stopPropagation(); window.cs.openPath(item.path); }} 
                      title="Open Location">📂</button>
                    <button 
                      className="btn" 
                      style={{ padding: '4px 8px', fontSize: 14, minWidth: 'unset', background: 'transparent' }} 
                      onClick={(e) => { e.stopPropagation(); handleTrash(item.path); }} 
                      title="Move to Recycle Bin">🗑️</button>
                    <button 
                      className="btn" 
                      style={{ padding: '4px 8px', fontSize: 14, minWidth: 'unset', background: 'transparent' }} 
                      onClick={(e) => { e.stopPropagation(); handleDelete(item.path); }} 
                      title="Permanently Delete">🔥</button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {loading && progress && path.length <= 3 && (
        <div className="modal-overlay" style={{ backdropFilter: 'blur(20px) saturate(200%)' }}>
          <div className="modal-box" style={{ width: 520, padding: '40px 32px', textAlign: 'center', background: 'var(--bg-surface)', border: '1px solid var(--border-glow)', borderRadius: 24, boxShadow: 'var(--shadow-glow)' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🚀</div>
            <div className="modal-title" style={{ fontSize: 24, marginBottom: 8, color: 'var(--text-1)', fontWeight: 600, textShadow: '0 0 10px rgba(255,255,255,0.2)' }}>Deep Scanning Drive...</div>
            <div style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 32 }}>
              Mapping sector sizes and calculating footprints natively at warp speed.
            </div>

            {/* Glowing Progress Bar */}
            <div style={{ position: 'relative', width: '100%', height: 12, background: 'rgba(255,255,255,0.05)', borderRadius: 6, overflow: 'hidden', marginBottom: 24, boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.5)' }}>
              <div style={{ 
                position: 'absolute', top: 0, left: 0, height: '100%', 
                width: progress.total > 0 ? `${Math.max((progress.current / progress.total) * 100, 2)}%` : '2%',
                background: 'linear-gradient(90deg, var(--accent-dark), var(--accent))',
                borderRadius: 6,
                boxShadow: '0 0 12px var(--accent-glow)',
                transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
              }} />
            </div>

            <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: 'var(--r-md)', padding: '16px 20px', textAlign: 'left', border: '1px solid var(--border)', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: 'var(--accent)', boxShadow: '0 0 8px var(--accent)' }} />
              <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'JetBrains Mono, monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: 8 }}>
                <span style={{ color: 'var(--accent)', fontWeight: 600 }}>SCANNING </span> 
                <span style={{ opacity: 0.8 }}>{progress.currentPath || 'Initializing...'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'JetBrains Mono, monospace' }}>
                  <span style={{ color: 'var(--text-1)' }}>FILES SCANNED:</span> {progress.files ? progress.files.toLocaleString() : 0}
                </div>
                <div style={{ fontSize: 12, color: 'var(--accent)', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>
                  {progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {needsAdmin && (
        <PermissionModal />
      )}
    </div>
  )
}
