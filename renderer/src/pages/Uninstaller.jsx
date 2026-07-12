import React, { useState, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useStore, fmtBytes, fmtDate } from '../store/useStore.js'
import ConfirmModal from '../components/ConfirmModal.jsx'
import SummaryModal from '../components/SummaryModal.jsx'

const SORT_KEYS = { name: 'name', size: 'sizeKB', date: 'installDate', pub: 'publisher' }

export default function Uninstaller() {
  const loc = useLocation()
  const initialSearch = new URLSearchParams(loc.search).get('search') || ''

  const [apps, setApps]               = useState([])
  const [loading, setLoading]         = useState(false)
  const [search, setSearch]           = useState(initialSearch)
  const [sortBy, setSortBy]           = useState('name')
  const [sortDir, setSortDir]         = useState(1)
  const [summary, setSummary]         = useState(null)
  
  // Selection State
  const [selectedApps, setSelectedApps] = useState(new Set())
  const [leftoversLoading, setLeftoversLoading] = useState(false)
  const [leftoverMap, setLeftoverMap] = useState({}) // appName -> leftovers[]
  
  // Bulk Uninstallation State
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleteMode, setDeleteMode]   = useState('ask') // 'permanent' | 'recycle'
  const [working, setWorking]         = useState(false)
  const [workProgress, setWorkProgress] = useState(0) // 0 to total
  const [workTotal, setWorkTotal]     = useState(0)
  const [workApp, setWorkApp]         = useState('')

  const addToast   = useStore(s => s.addToast)
  const isLowSpace = useStore(s => s.isLowSpace)
  const settings   = useStore(s => s.settings)
  const diskFree   = useStore(s => s.diskFree)
  const lowSpaceGB = settings.lowSpaceThresholdGB || 5
  const freeGB     = diskFree / (1024 ** 3)
  const autoPermMode = isLowSpace || freeGB < lowSpaceGB

  useEffect(() => { loadApps() }, [])

  async function loadApps() {
    setLoading(true)
    setSelectedApps(new Set())
    setLeftoverMap({})
    try {
      const list = await window.cs.getInstalledApps()
      setApps(list || [])
    } catch (e) { addToast('Failed to load installed apps', 'error') }
    finally { setLoading(false) }
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return apps
      .filter(a => !q || a.name?.toLowerCase().includes(q) || a.publisher?.toLowerCase().includes(q))
      .sort((a, b) => {
        const key = SORT_KEYS[sortBy] || 'name'
        const av = a[key] || 0, bv = b[key] || 0
        if (typeof av === 'string') return sortDir * av.localeCompare(bv)
        return sortDir * (av - bv)
      })
  }, [apps, search, sortBy, sortDir])

  function toggleSort(key) {
    if (sortBy === key) setSortDir(d => -d)
    else { setSortBy(key); setSortDir(1) }
  }

  function toggleSelect(appName) {
    const next = new Set(selectedApps)
    if (next.has(appName)) {
      next.delete(appName)
    } else {
      next.add(appName)
      // Background scan for leftovers
      const app = apps.find(a => a.name === appName)
      if (app && !leftoverMap[appName]) {
        window.cs.scanLeftovers(app.name, app.installLocation).then(res => {
          setLeftoverMap(prev => ({ ...prev, [appName]: res || [] }))
        }).catch(console.error)
      }
    }
    setSelectedApps(next)
  }

  function toggleSelectAll() {
    if (selectedApps.size === filtered.length) {
      setSelectedApps(new Set())
    } else {
      const next = new Set(filtered.map(a => a.name))
      setSelectedApps(next)
      // Kick off leftover scans for newly selected apps up to a limit so we don't spam the disk
      let scansStarted = 0
      for (const a of filtered) {
        if (!leftoverMap[a.name] && scansStarted < 10) {
          scansStarted++
          window.cs.scanLeftovers(a.name, a.installLocation).then(res => {
            setLeftoverMap(prev => ({ ...prev, [a.name]: res || [] }))
          }).catch(console.error)
        }
      }
    }
  }

  const isPro = useStore(s => s.isPro)
  const navigate = useNavigate()

  async function handleBulkUninstall() {
    if (!isPro) {
      navigate('/gopro')
      return
    }
    if (selectedApps.size === 0) return
    setConfirmOpen(false)
    setWorking(true)
    setWorkTotal(selectedApps.size)
    setWorkProgress(0)

    const permanent = autoPermMode || deleteMode === 'permanent'
    const toUninstall = apps.filter(a => selectedApps.has(a.name)).map(a => ({
      ...a,
      leftovers: leftoverMap[a.name] || []
    }))

    try {
      // In a real app we might stream progress via IPC, 
      // but for now we just show a generic "Uninstalling..." spinner,
      // or we can invoke them sequentially from the frontend for better UI updates.
      // Since we want the UI to update per app, let's do the loop in frontend calling standard uninstallApp.
      
      let successCount = 0
      let freedBytes = 0
      let i = 0;
      const allDeletedItems = []

      for (const app of toUninstall) {
        i++;
        setWorkProgress(i)
        setWorkApp(app.name)
        const res = await window.cs.uninstallBulkApp({ apps: [{...app}], permanent })
        // The bulk handler returns an array of results
        if (res && res[0] && res[0].success) {
          successCount++
          // Base size recovered
          freedBytes += (app.sizeKB || 0) * 1024
          
          let appDeleted = []
          // Additional leftover size recovered
          if (res[0].cleanResults) {
            for (const cr of res[0].cleanResults) {
              if (cr.success && cr.path) {
                appDeleted.push(cr.path)
                const lo = app.leftovers.find(l => l.path === cr.path)
                if (lo && lo.bytes) freedBytes += lo.bytes
              }
            }
          }
          if (appDeleted.length > 0) {
            allDeletedItems.push({ appName: app.name, items: appDeleted })
          }
        }
      }
      
      setSummary({
        successCount,
        totalCount: toUninstall.length,
        freedBytes,
        deletedItems: allDeletedItems
      })
      await loadApps()
    } catch (e) {
      addToast('Bulk uninstall failed: ' + e.message, 'error')
    }
    setWorking(false)
  }

  const selectedSize = Array.from(selectedApps).reduce((acc, name) => {
    const a = apps.find(x => x.name === name)
    return acc + (a?.sizeKB || 0)
  }, 0)

  const selectedLeftovers = Array.from(selectedApps).reduce((acc, name) => {
    const lo = leftoverMap[name] || []
    return acc + lo.reduce((sum, item) => sum + (item.bytes || 0), 0)
  }, 0)

  return (
    <div className="animate-fade-up page-container" style={{ display: 'flex', flexDirection: 'column' }}>

      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="page-title">
            Uninstaller
            <span className="badge badge-success" style={{ marginLeft: 8 }}>{apps.length} Apps</span>
          </div>
          <div className="page-desc">Safely remove installed programs and thoroughly clean up leftover registry keys and AppData folders.</div>
        </div>
        
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={loadApps} disabled={loading || working}>
            {loading ? 'Scanning...' : '🔄 Refresh List'}
          </button>
          <button 
            className="btn btn-danger" 
            disabled={selectedApps.size === 0 || working}
            onClick={() => setConfirmOpen(true)}
          >
            🗑 Bulk Uninstall ({selectedApps.size})
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
        <div className="search-bar" style={{ flex: 1, maxWidth: 400 }}>
          <span>🔍</span>
          <input
            placeholder="Search installed software..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        
        {selectedApps.size > 0 && (
          <div className="animate-slide-in" style={{ display: 'flex', gap: 24, alignItems: 'center', background: 'var(--bg-card)', padding: '0 20px', borderRadius: 'var(--r-md)', border: '1px solid var(--border)' }}>
            <div style={{ color: 'var(--text-2)' }}>
              Selected Size: <span style={{ color: 'var(--text-1)', fontWeight: 600 }}>{fmtBytes(selectedSize * 1024)}</span>
            </div>
            {selectedLeftovers > 0 && (
              <div style={{ color: 'var(--text-2)' }}>
                Leftover Junk: <span style={{ color: 'var(--warning)', fontWeight: 600 }}>{fmtBytes(selectedLeftovers)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {working ? (
        <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
          <div style={{ position: 'relative', width: 64, height: 64 }}>
            <svg style={{ animation: 'spin 2s linear infinite', width: '100%', height: '100%', color: 'var(--accent)' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" strokeOpacity="0.25"/>
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-1)', marginBottom: 8 }}>
              Uninstalling {workProgress} of {workTotal}...
            </div>
            <div style={{ color: 'var(--accent)', fontSize: 15 }}>
              Currently removing: {workApp}
            </div>
          </div>
          <div style={{ width: 400, maxWidth: '100%' }}>
            <div className="progress-bar">
              <div className="progress-fill active" style={{ width: `${(workProgress / workTotal) * 100}%` }} />
            </div>
          </div>
        </div>
      ) : (
        <div className="table-container" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div className="table-header app-grid">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <input 
                type="checkbox" 
                className="checkbox"
                checked={selectedApps.size > 0 && selectedApps.size === filtered.length}
                onChange={toggleSelectAll}
              />
            </div>
            <div style={{ cursor: 'pointer' }} onClick={() => toggleSort('name')}>
              App Name {sortBy === 'name' ? (sortDir > 0 ? '↑' : '↓') : ''}
            </div>
            <div style={{ cursor: 'pointer' }} onClick={() => toggleSort('pub')}>
              Publisher {sortBy === 'pub' ? (sortDir > 0 ? '↑' : '↓') : ''}
            </div>
            <div style={{ cursor: 'pointer', textAlign: 'right' }} onClick={() => toggleSort('size')}>
              Size {sortBy === 'size' ? (sortDir > 0 ? '↑' : '↓') : ''}
            </div>
            <div style={{ cursor: 'pointer', textAlign: 'right' }} onClick={() => toggleSort('date')}>
              Installed {sortBy === 'date' ? (sortDir > 0 ? '↑' : '↓') : ''}
            </div>
          </div>

          <div style={{ overflowY: 'auto', flex: 1 }}>
            {loading ? (
              <div style={{ padding: 40, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 56, width: '100%' }} />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: 60, textAlign: 'center' }}>
                <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }}>📭</div>
                <div style={{ fontSize: 20, color: 'var(--text-1)', fontWeight: 600, marginBottom: 8 }}>No applications found</div>
                <div style={{ color: 'var(--text-3)' }}>Try adjusting your search filters</div>
              </div>
            ) : (
              filtered.map(app => (
                <label 
                  key={app.name} 
                  className={`table-row app-grid ${selectedApps.has(app.name) ? 'selected' : ''}`}
                  style={{ cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <input 
                      type="checkbox" 
                      className="checkbox"
                      checked={selectedApps.has(app.name)}
                      onChange={() => toggleSelect(app.name)}
                    />
                  </div>
                  <div>
                    <div className="app-row-name">{app.name}</div>
                    <div className="app-row-sub">{app.version || 'Unknown Version'}</div>
                  </div>
                  <div style={{ color: 'var(--text-2)', fontSize: 13, alignSelf: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {app.publisher || '--'}
                  </div>
                  <div style={{ color: 'var(--text-1)', fontWeight: 500, alignSelf: 'center', textAlign: 'right' }}>
                    {app.sizeKB > 0 ? fmtBytes(app.sizeKB * 1024) : '--'}
                  </div>
                  <div style={{ color: 'var(--text-3)', fontSize: 13, alignSelf: 'center', textAlign: 'right' }}>
                    {app.installDate ? fmtDate(app.installDate) : '--'}
                  </div>
                </label>
              ))
            )}
          </div>
        </div>
      )}

      {confirmOpen && (
        <ConfirmModal
          icon="🗑"
          title={`Uninstall ${selectedApps.size} Applications?`}
          body={
            <div>
              <p style={{ marginBottom: 12 }}>
                You are about to uninstall <strong>{selectedApps.size} programs</strong>.
                CleanSweep will automatically attempt to run silent uninstallers and remove left-over junk files.
              </p>
              
              {!autoPermMode && (
                <div style={{ display: 'flex', gap: 16, marginTop: 24, background: 'var(--bg-surface)', padding: 16, borderRadius: 'var(--r-md)', border: '1px solid var(--border)' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: 'var(--text-1)' }}>
                    <input type="radio" name="dmode" checked={deleteMode === 'ask'} onChange={() => setDeleteMode('ask')} />
                    Move Leftovers to Recycle Bin
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: 'var(--danger)' }}>
                    <input type="radio" name="dmode" checked={deleteMode === 'permanent'} onChange={() => setDeleteMode('permanent')} />
                    Permanently Delete Leftovers
                  </label>
                </div>
              )}
            </div>
          }
          confirmLabel="Start Bulk Uninstall"
          confirmClass="btn btn-danger"
          onConfirm={handleBulkUninstall}
          onCancel={() => setConfirmOpen(false)}
        />
      )}

      {summary && (
        <SummaryModal 
          successCount={summary.successCount}
          totalCount={summary.totalCount}
          freedBytes={summary.freedBytes}
          deletedItems={summary.deletedItems}
          onClose={() => {
            setSummary(null)
            setSelectedApps(new Set())
          }}
        />
      )}
    </div>
  )
}
