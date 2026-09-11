import React, { useState, useEffect } from 'react'
import { fmtBytes, useStore } from '../store/useStore.js'
import ProLock from '../components/ProLock.jsx'

export default function LargeFiles() {
  const [items, setItems] = useState([])
  const [selectedItems, setSelectedItems] = useState(new Set())
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(null)
  const addToast = useStore(s => s.addToast)

  useEffect(() => {
    fetchLargeFiles()
    const off = window.cs.on('disk:progress', (e, p) => setProgress(p))
    return () => off()
  }, [])

  async function fetchLargeFiles() {
    setLoading(true)
    try {
      const res = await window.cs.invoke('disk:largeFiles')
      setItems(res || [])
      setSelectedItems(new Set())
    } catch (e) {
      addToast('Failed to fetch large files', 'error')
    }
    setLoading(false)
  }

  async function handleBatchDelete() {
    if (selectedItems.size === 0) return;
    if (!window.confirm(`Are you sure you want to delete ${selectedItems.size} selected files?`)) return;
    
    setLoading(true);
    let permanentFailures = [];
    
    for (const itemPath of selectedItems) {
      const res = await window.cs.trashItem(itemPath);
      if (!res || !res.success) {
        permanentFailures.push(itemPath);
      }
    }
    
    if (permanentFailures.length > 0) {
      if (window.confirm(`${permanentFailures.length} files failed to move to the Recycle Bin (likely too large). Permanently delete them?`)) {
        for (const itemPath of permanentFailures) {
          await window.cs.invoke('shell:deleteItem', itemPath);
        }
        addToast(`Deleted ${selectedItems.size} files`, 'success');
      } else {
        addToast(`Moved ${selectedItems.size - permanentFailures.length} files to Recycle Bin`, 'warning');
      }
    } else {
      addToast(`Moved ${selectedItems.size} files to Recycle Bin`, 'success');
    }
    
    fetchLargeFiles();
  }

  async function handleTrash(itemPath) {
    if (window.confirm(`Are you sure you want to move this to the Recycle Bin?\n${itemPath}`)) {
      const res = await window.cs.trashItem(itemPath)
      if (res && res.success) {
        addToast('Moved to Recycle Bin', 'success')
        fetchLargeFiles()
      } else {
        if (window.confirm(`Failed to move to Recycle Bin (it might be too large). Permanently delete instead?\n\nError: ${res?.error || 'Unknown'}`)) {
          const delRes = await window.cs.invoke('shell:deleteItem', itemPath)
          if (delRes && delRes.success) {
            addToast('Permanently deleted', 'success')
            fetchLargeFiles()
          } else {
            addToast('Failed to delete permanently', 'error')
          }
        }
      }
    }
  }

  return (
    <ProLock featureName="Large Files Finder">
      <div className="page-container animate-fade-up">
        <div className="page-header">
          <div>
            <div className="page-title">Large Files</div>
            <div className="page-sub">
              {items.length > 0 
                ? `Found ${items.length} massive files taking up space.`
                : 'Run a fast scan to discover large files.'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            {selectedItems.size > 0 && (
              <button className="btn btn-primary" style={{ background: 'var(--error)' }} onClick={handleBatchDelete}>
                🗑️ Delete Selected ({selectedItems.size})
              </button>
            )}
            <button className="btn btn-secondary" onClick={async () => {
              const folder = await window.cs.invoke('app:selectFolder');
              if (!folder) return;
              setLoading(true);
              try {
                await window.cs.invoke('disk:analyze', folder, true);
                fetchLargeFiles();
              } catch(e) {}
              setLoading(false);
            }}>
              📁 Scan Custom Drive
            </button>
            <button className="btn btn-secondary" onClick={fetchLargeFiles}>
              🔄 Refresh
            </button>
          </div>
        </div>

        {loading && items.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <div className="spinner" style={{ margin: '0 auto 16px', width: 24, height: 24 }} />
            <div style={{ color: 'var(--text-2)', marginBottom: 8 }}>Scanning drive for large files...</div>
            {progress && (
              <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'JetBrains Mono, monospace' }}>
                <span style={{ color: 'var(--accent)' }}>{progress.currentPath || 'Initializing...'}</span>
                <br/>
                Files Scanned: {progress.files ? progress.files.toLocaleString() : 0}
              </div>
            )}
          </div>
        )}

        {loading && items.length > 0 && (
          <div className="card" style={{ padding: '16px', textAlign: 'center', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            <div className="spinner" style={{ width: 20, height: 20 }} />
            <div style={{ color: 'var(--text-2)', fontSize: 13 }}>Scanning drive...</div>
            {progress && (
              <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'JetBrains Mono, monospace', flex: 1, textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                <span style={{ color: 'var(--accent)' }}>{progress.currentPath || 'Initializing...'}</span>
              </div>
            )}
          </div>
        )}

        {!loading && items.length === 0 ? (
          <div className="card" style={{ padding: '40px 20px', textAlign: 'center' }}>
            <div style={{ color: 'var(--text-2)', marginBottom: 16 }}>No large files found in cache. We need to scan your drive to find them.</div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={async () => {
                setLoading(true);
                try {
                  await window.cs.invoke('disk:analyze', 'USER_PROFILE', true);
                  fetchLargeFiles();
                } catch(e) {}
                setLoading(false);
              }}>
                🚀 Scan User Profile
              </button>
              <button className="btn btn-secondary" onClick={async () => {
                const folder = await window.cs.invoke('app:selectFolder');
                if (!folder) return;
                setLoading(true);
                try {
                  await window.cs.invoke('disk:analyze', folder, true);
                  fetchLargeFiles();
                } catch(e) {}
                setLoading(false);
              }}>
                📁 Scan Custom Drive
              </button>
            </div>
          </div>
        ) : items.length > 0 ? (
          <div className="table-container">
            <div className="table-header" style={{ display: 'grid', gridTemplateColumns: '40px 40px 3fr 1fr 120px', padding: '12px 20px', gap: 10, alignItems: 'center' }}>
              <input 
                type="checkbox" 
                checked={items.length > 0 && selectedItems.size === items.length}
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedItems(new Set(items.map(i => i.path)))
                  } else {
                    setSelectedItems(new Set())
                  }
                }}
                style={{ width: 16, height: 16, cursor: 'pointer' }}
              />
              <div />
              <div>FILE NAME / PATH</div>
              <div style={{ textAlign: 'right' }}>SIZE</div>
              <div style={{ textAlign: 'center' }}>ACTIONS</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {items.map((item, i) => (
                <div key={item.path} className="table-row" style={{ display: 'grid', gridTemplateColumns: '40px 40px 3fr 1fr 120px', gap: 10, alignItems: 'center', padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
                  <input 
                    type="checkbox"
                    checked={selectedItems.has(item.path)}
                    onChange={(e) => {
                      const newSet = new Set(selectedItems)
                      if (e.target.checked) newSet.add(item.path)
                      else newSet.delete(item.path)
                      setSelectedItems(newSet)
                    }}
                    style={{ width: 16, height: 16, cursor: 'pointer' }}
                  />
                  <div style={{ fontSize: 18 }}>📄</div>
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.path}
                    </div>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--warning)', textAlign: 'right', fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmtBytes(item.bytes)}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                    <button className="btn" style={{ padding: '4px 8px', fontSize: 14, minWidth: 'unset', background: 'transparent' }} onClick={() => window.cs.openPath(item.path)} title="Open Location">📂</button>
                    <button className="btn" style={{ padding: '4px 8px', fontSize: 14, minWidth: 'unset', background: 'transparent' }} onClick={() => handleTrash(item.path)} title="Move to Recycle Bin">🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </ProLock>
  )
}
