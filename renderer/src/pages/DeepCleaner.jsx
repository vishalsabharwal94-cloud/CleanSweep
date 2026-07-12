import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, fmtBytes } from '../store/useStore.js'

export default function DeepCleaner() {
  const navigate = useNavigate()
  const isPro = useStore(s => s.isPro)
  const [categories, setCategories]     = useState([])
  const [selected, setSelected]         = useState(new Set())
  const [loading, setLoading]           = useState(false)
  const [cleaning, setCleaning]         = useState(false)
  const [result, setResult]             = useState(null)
  const [deleteMode, setDeleteMode]     = useState('ask') // 'permanent' | 'recycle'

  const addToast    = useStore(s => s.addToast)
  const isLowSpace  = useStore(s => s.isLowSpace)
  const settings    = useStore(s => s.settings)
  const loadSystemInfo = useStore(s => s.loadSystemInfo)
  const diskFree    = useStore(s => s.diskFree)
  const lowSpaceGB  = settings.lowSpaceThresholdGB || 5
  const freeGB      = diskFree / (1024 ** 3)
  const autoPermMode = isLowSpace || freeGB < lowSpaceGB

  useEffect(() => { scan() }, [])

  async function scan() {
    setLoading(true)
    setResult(null)
    try {
      const cats = await window.cs.scanTemp()
      const sorted = (cats || []).sort((a, b) => (b.bytes || 0) - (a.bytes || 0))
      setCategories(sorted)
      // Auto-select all non-empty
      setSelected(new Set(sorted.filter(c => c.bytes > 0).map(c => c.name)))
    } catch (e) {
      addToast('Scan failed: ' + e.message, 'error')
    }
    setLoading(false)
  }

  function toggleCat(name) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })
  }

  function selectAll() {
    setSelected(new Set(categories.filter(c => c.bytes > 0).map(c => c.name)))
  }

  function deselectAll() { setSelected(new Set()) }

  async function clean() {
    if (!isPro) {
      navigate('/gopro')
      return
    }

    if (selected.size === 0) { addToast('Select at least one category', 'warning'); return }
    setCleaning(true)
    setResult(null)

    const permanent = autoPermMode
      ? true
      : (settings.deleteMode === 'permanent' || deleteMode === 'permanent')

    try {
      const res = await window.cs.cleanFiles({
        categories: [...selected],
        permanent,
      })
      setResult({ ...res, permanent })
      if (res.freedBytes > 0) {
        addToast(`✅ Cleaned ${fmtBytes(res.freedBytes)} of junk files!`, 'success', 5000)
        await loadSystemInfo()
        await scan()
      } else {
        addToast('Cleaned — files may have already been empty', 'info')
      }
    } catch (e) {
      addToast('Cleaning failed: ' + e.message, 'error')
    }
    setCleaning(false)
  }

  const selectedBytes = categories
    .filter(c => selected.has(c.name))
    .reduce((s, c) => s + (c.bytes || 0), 0)

  const totalBytes = categories.reduce((s, c) => s + (c.bytes || 0), 0)

  return (
    <div className="page-container animate-fade-up">
        {/* Header */}
        <div className="page-header">
          <div>
            <div className="page-title">Deep Cleaner</div>
            <div className="page-sub">
              {categories.length} categories · {fmtBytes(totalBytes)} total junk found
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn" style={{ background: 'transparent', border: '1px solid var(--border)' }} onClick={scan} disabled={loading || cleaning}>
              {loading ? <><div className="spinner" /> Scanning…</> : '🔄 Re-Scan'}
            </button>
            <button
              className="btn btn-primary"
              onClick={clean}
              disabled={cleaning || loading || selected.size === 0}
            >
              {cleaning
                ? <><div className="spinner" /> Cleaning…</>
                : `🧹 Clean ${fmtBytes(selectedBytes)}`}
            </button>
          </div>
        </div>

        {/* Auto permanent delete banner */}
        {autoPermMode && (
          <div className="alert-banner" style={{ display: 'flex', gap: 12, padding: 16, background: 'rgba(255, 71, 87, 0.1)', border: '1px solid var(--danger)', borderRadius: 8, marginBottom: 24 }}>
            <span style={{ fontSize: 18 }}>🔴</span>
            <div>
              <strong style={{ color: 'var(--danger)' }}>Auto Mode:</strong> Low disk space detected ({fmtBytes(diskFree)} free) — permanent delete will be used for maximum space recovery.
            </div>
          </div>
        )}

        {/* Delete mode (only when setting is 'ask') */}
        {!autoPermMode && settings.deleteMode === 'ask' && (
          <div className="card" style={{ padding: '16px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)' }}>Delete Mode:</span>
            <div style={{ display: 'flex', gap: 8, background: 'var(--bg-elevated)', padding: 4, borderRadius: 6, border: '1px solid var(--border)' }}>
              <button 
                style={{ 
                  padding: '6px 12px', fontSize: 12, borderRadius: 4, cursor: 'pointer', border: 'none', 
                  background: deleteMode === 'recycle' ? 'rgba(255,255,255,0.1)' : 'transparent', 
                  color: deleteMode === 'recycle' ? '#fff' : 'var(--text-2)' 
                }} 
                onClick={() => setDeleteMode('recycle')}
              >
                ♻️ Recycle Bin
              </button>
              <button 
                style={{ 
                  padding: '6px 12px', fontSize: 12, borderRadius: 4, cursor: 'pointer', border: 'none', 
                  background: deleteMode === 'permanent' ? 'rgba(255, 71, 87, 0.15)' : 'transparent', 
                  color: deleteMode === 'permanent' ? 'var(--danger)' : 'var(--text-2)' 
                }} 
                onClick={() => setDeleteMode('permanent')}
              >
                🗑️ Permanent Delete
              </button>
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-3)', marginLeft: 'auto' }}>
              {deleteMode === 'permanent' ? 'Files will be deleted forever' : 'Files moved to Recycle Bin'}
            </span>
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="card" style={{
            marginBottom: 24, padding: 16,
            borderColor: result.freedBytes > 0 ? 'rgba(46,213,115,0.3)' : 'var(--border)',
            background: result.freedBytes > 0 ? 'rgba(46,213,115,0.05)' : 'var(--bg-card)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 24 }}>{result.freedBytes > 0 ? '✅' : 'ℹ️'}</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: result.freedBytes > 0 ? 'var(--success)' : 'var(--text-1)' }}>
                  {result.freedBytes > 0 ? `Freed ${fmtBytes(result.freedBytes)}!` : 'Clean Complete'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2 }}>
                  {result.permanent ? 'Files permanently deleted' : 'Files moved to Recycle Bin'}
                  {result.errors?.length > 0 && ` · ${result.errors.length} item(s) skipped`}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Categories Table */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <div className="spinner" style={{ margin: '0 auto 16px', width: 24, height: 24, borderTopColor: 'var(--accent)' }} />
            <div style={{ color: 'var(--text-2)', fontSize: 13 }}>Scanning system for junk files…</div>
          </div>
        ) : categories.length > 0 && (
          <div className="table-container">
            <div className="table-header" style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '12px 20px' }}>
              <button className="btn" style={{ padding: '4px 10px', fontSize: 11, background: 'transparent', border: '1px solid var(--border)' }} onClick={selectAll}>Select All</button>
              <button className="btn" style={{ padding: '4px 10px', fontSize: 11, background: 'transparent', border: '1px solid var(--border)' }} onClick={deselectAll}>Deselect All</button>
              <span style={{ fontSize: 12, color: 'var(--text-3)' }}>
                {selected.size} of {categories.length} selected · {fmtBytes(selectedBytes)} to clean
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {categories.map(cat => {
                const sel = selected.has(cat.name)
                const empty = !cat.bytes || cat.bytes === 0
                return (
                  <div
                    key={cat.name}
                    className={`table-row ${sel ? 'selected' : ''}`}
                    onClick={() => !empty && toggleCat(cat.name)}
                    style={{ 
                      cursor: empty ? 'not-allowed' : 'pointer', 
                      opacity: empty ? 0.5 : 1,
                      display: 'grid',
                      gridTemplateColumns: '40px 2fr 1fr 1fr',
                      alignItems: 'center',
                      padding: '12px 20px',
                      borderBottom: '1px solid var(--border)'
                    }}
                  >
                    <div>
                      <input 
                        type="checkbox" 
                        className="checkbox" 
                        checked={sel} 
                        readOnly 
                        disabled={empty}
                      />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-1)' }}>
                          {cat.name}
                        </div>
                        {cat.name.match(/Temp|Cache|Logs|Crash|Update/i) && (
                          <span style={{ fontSize: 10, padding: '2px 6px', background: 'var(--success-dim)', color: 'var(--success)', borderRadius: 4, fontWeight: 700 }}>✅ SAFE TO DELETE</span>
                        )}
                        {cat.name.match(/Downloads|Recycle/i) && (
                          <span style={{ fontSize: 10, padding: '2px 6px', background: 'var(--warning-dim)', color: 'var(--warning)', borderRadius: 4, fontWeight: 700 }}>⚠️ REVIEW FIRST</span>
                        )}
                      </div>
                      {cat.requiresAdmin && <span style={{ fontSize: 10, padding: '2px 6px', background: 'var(--warning)', color: '#000', borderRadius: 4, fontWeight: 600 }}>ADMIN</span>}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
                      {cat.fileCount ? `${cat.fileCount.toLocaleString()} files` : 'Empty'}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-1)', textAlign: 'right' }}>
                      {fmtBytes(cat.bytes || 0)}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
  )
}
