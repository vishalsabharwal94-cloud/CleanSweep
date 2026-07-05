import React, { useState } from 'react'
import { fmtBytes } from '../store/useStore.js'
import { useStore } from '../store/useStore.js'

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
          <div style={{ color: 'var(--text-2)', fontSize: 13 }}>This folder is empty or access is denied.</div>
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

      {loading && progress && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ width: 480, padding: '32px 24px', textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 20px', width: 36, height: 36, borderTopColor: 'var(--accent)', borderWidth: 3 }} />
            <div className="modal-title" style={{ fontSize: 20, marginBottom: 8 }}>Deep Scanning Drive...</div>
            <div style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 24 }}>
              Mapping sector sizes and calculating directory footprints natively.
            </div>

            <div style={{ background: 'var(--bg-hover)', borderRadius: 'var(--r-md)', padding: 16, textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>
                <span>Root Folders Analyzed</span>
                <span>{progress.currentIdx} / {progress.totalIdx || '?'}</span>
              </div>
              
              <div style={{ height: 6, background: '#111', borderRadius: 3, overflow: 'hidden', marginBottom: 16 }}>
                <div style={{ 
                  height: '100%', 
                  background: 'var(--accent)', 
                  width: `${progress.totalIdx ? (progress.currentIdx / progress.totalIdx) * 100 : 0}%`,
                  transition: 'width 0.2s ease-out'
                }} />
              </div>

              <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: 4 }}>
                <span style={{ color: 'var(--text-1)' }}>Scanning:</span> {progress.currentPath}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'monospace' }}>
                <span style={{ color: 'var(--text-1)' }}>Files Counted:</span> {progress.files.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
