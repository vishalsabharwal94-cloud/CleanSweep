import React, { useState } from 'react'
import { useStore, fmtBytes } from '../store/useStore.js'
import ProLock from '../components/ProLock.jsx'

export default function DataManager() {
  const [activeTab, setActiveTab] = useState('sorter') // 'sorter' | 'duplicates'
  
  // Sorter State
  const [sorterPath, setSorterPath] = useState('')
  const [isSorting, setIsSorting] = useState(false)
  const [sortResult, setSortResult] = useState(null)
  const [isDryRun, setIsDryRun] = useState(false)
  const [isRecursive, setIsRecursive] = useState(false)

  // Duplicates State
  const [dupPath, setDupPath] = useState('')
  const [isScanningDup, setIsScanningDup] = useState(false)
  const [isCleaningDup, setIsCleaningDup] = useState(false)
  const [duplicates, setDuplicates] = useState([])
  const [selectedDups, setSelectedDups] = useState(new Set())
  const [dupResult, setDupResult] = useState(null)
  const [deleteMode, setDeleteMode] = useState('recycle')

  const addToast = useStore(s => s.addToast)

  // --- Auto Sorter Methods ---
  async function selectSorterFolder() {
    const p = await window.cs.selectFolder()
    if (p) setSorterPath(p)
  }

  async function runSorter() {
    if (!sorterPath) return
    setIsSorting(true)
    setSortResult(null)
    try {
      const res = await window.cs.organizeData({ path: sorterPath, dryRun: isDryRun, recursive: isRecursive })
      if (res && res.success) {
        setSortResult(res)
        if (res.dryRun) {
          addToast(`Dry Run: ${res.moved} files would be organized.`, 'info')
        } else {
          addToast(`✅ Organized ${res.moved} files successfully!`, 'success')
        }
      } else {
        addToast(res?.error || 'Failed to organize files', 'error')
      }
    } catch (e) {
      addToast('Error: ' + e.message, 'error')
    }
    setIsSorting(false)
  }

  // --- Duplicate Destroyer Methods ---
  async function selectDupFolder() {
    const p = await window.cs.selectFolder()
    if (p) {
        setDupPath(p)
        setDuplicates([])
        setSelectedDups(new Set())
        setDupResult(null)
    }
  }

  async function runScanDup() {
    if (!dupPath) return
    setIsScanningDup(true)
    setDupResult(null)
    setDuplicates([])
    setSelectedDups(new Set())
    try {
      const res = await window.cs.scanDuplicates(dupPath)
      setDuplicates(res || [])
      
      // Auto-select all copies (keep original)
      const toSelect = new Set()
      ;(res || []).forEach(group => {
          group.copies.forEach(c => toSelect.add(c.path))
      })
      setSelectedDups(toSelect)
      
      if (res && res.length > 0) {
        addToast(`Found ${res.length} groups of duplicates`, 'info')
      } else {
        addToast('No exact duplicates found in this folder.', 'success')
      }
    } catch (e) {
      addToast('Error scanning: ' + e.message, 'error')
    }
    setIsScanningDup(false)
  }

  function toggleDupSelection(path) {
    setSelectedDups(prev => {
        const next = new Set(prev)
        next.has(path) ? next.delete(path) : next.add(path)
        return next
    })
  }

  async function cleanDuplicates() {
    if (selectedDups.size === 0) return
    setIsCleaningDup(true)
    try {
      const permanent = deleteMode === 'permanent'
      const res = await window.cs.cleanDuplicates({
          paths: Array.from(selectedDups),
          permanent
      })
      
      if (res && res.success) {
          setDupResult(res)
          addToast(`✅ Freed ${fmtBytes(res.freedBytes)}!`, 'success')
          // Remove cleaned items from the list
          const remainingGroups = duplicates.map(g => {
              const remainingCopies = g.copies.filter(c => !selectedDups.has(c.path))
              return { ...g, copies: remainingCopies }
          }).filter(g => g.copies.length > 0)
          
          setDuplicates(remainingGroups)
          setSelectedDups(new Set())
      } else {
          addToast('Failed to clean some duplicates', 'error')
      }
    } catch (e) {
      addToast('Error cleaning: ' + e.message, 'error')
    }
    setIsCleaningDup(false)
  }

  const selectedDupBytes = Array.from(selectedDups).reduce((acc, path) => {
      for (const g of duplicates) {
          const file = g.copies.find(c => c.path === path)
          if (file) return acc + file.size
      }
      return acc
  }, 0)

  return (
    <ProLock featureName="File Organizer & Duplicate Destroyer">
    <div className="page-container animate-fade-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">File Organizer</div>
          <div className="page-sub">Intelligently sort files and destroy duplicates</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 24, display: 'flex', gap: 16, borderBottom: '1px solid var(--border)' }}>
        <button 
            className={`tab ${activeTab === 'sorter' ? 'active' : ''}`}
            onClick={() => setActiveTab('sorter')}
            style={{ 
                background: 'transparent', border: 'none', padding: '12px 0', 
                color: activeTab === 'sorter' ? 'var(--accent)' : 'var(--text-2)',
                borderBottom: activeTab === 'sorter' ? '2px solid var(--accent)' : '2px solid transparent',
                cursor: 'pointer', fontWeight: 600, fontSize: 15
            }}
        >
            ✨ Auto-Sorter
        </button>
        <button 
            className={`tab ${activeTab === 'duplicates' ? 'active' : ''}`}
            onClick={() => setActiveTab('duplicates')}
            style={{ 
                background: 'transparent', border: 'none', padding: '12px 0', 
                color: activeTab === 'duplicates' ? 'var(--accent)' : 'var(--text-2)',
                borderBottom: activeTab === 'duplicates' ? '2px solid var(--accent)' : '2px solid transparent',
                cursor: 'pointer', fontWeight: 600, fontSize: 15
            }}
        >
            🗑️ Duplicate Destroyer
        </button>
      </div>

      {/* --- AUTO SORTER VIEW --- */}
      {activeTab === 'sorter' && (
          <div className="animate-fade-in">
              <div className="card" style={{ padding: 24, marginBottom: 24 }}>
                  <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8, color: 'var(--text-1)' }}>One-Click Organization</div>
                  <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 24, lineHeight: 1.5 }}>
                      Select a chaotic folder (like your Downloads or Desktop). CleanSweep will instantly categorize and move all files into pristine sub-folders based on their type (Images, Videos, Documents, Design Files, Code, etc.).
                  </div>

                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <input 
                          type="text" 
                          readOnly 
                          value={sorterPath} 
                          placeholder="No folder selected..." 
                          style={{ flex: 1, padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-base)', color: 'var(--text-1)', fontSize: 14 }}
                      />
                      <button className="btn" onClick={selectSorterFolder} style={{ padding: '12px 20px', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                          📁 Browse
                      </button>
                      <button 
                          className="btn btn-primary" 
                          onClick={runSorter} 
                          disabled={!sorterPath || isSorting}
                          style={{ padding: '12px 24px' }}
                      >
                          {isSorting ? <><div className="spinner" /> {isDryRun ? 'Scanning...' : 'Sorting...'}</> : (isDryRun ? '👀 Preview' : '✨ Magic Sort')}
                      </button>
                  </div>
                  
                  <div style={{ marginTop: 16, display: 'flex', gap: 24, fontSize: 14, color: 'var(--text-2)' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                          <input type="checkbox" checked={isDryRun} onChange={(e) => setIsDryRun(e.target.checked)} />
                          Dry Run (Preview changes without moving)
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                          <input type="checkbox" checked={isRecursive} onChange={(e) => setIsRecursive(e.target.checked)} />
                          Include Subfolders (Recursive)
                      </label>
                  </div>
              </div>

              {sortResult && (
                  <div className="card animate-fade-in" style={{ padding: 24 }}>
                      <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--success)', marginBottom: 16 }}>
                          {sortResult.dryRun ? 'Preview Results' : 'Organization Complete!'}
                      </div>
                      <div style={{ display: 'flex', gap: 32 }}>
                          <div>
                              <div style={{ fontSize: 12, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: 1 }}>Files</div>
                              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-1)' }}>{sortResult.moved}</div>
                          </div>
                          <div>
                              <div style={{ fontSize: 12, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: 1 }}>Data</div>
                              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-1)' }}>{fmtBytes(sortResult.bytesMoved || 0)}</div>
                          </div>
                      </div>
                      
                      {sortResult.moves && sortResult.moves.length > 0 && (
                          <div style={{ marginTop: 24, maxHeight: 300, overflowY: 'auto', background: 'var(--bg-base)', borderRadius: 8, padding: 12 }}>
                              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 8, paddingLeft: 8 }}>
                                  {sortResult.dryRun ? 'Planned Moves:' : 'Moved Files:'}
                              </div>
                              {sortResult.moves.map((m, i) => (
                                  <div key={i} style={{ padding: '8px', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                                      <div style={{ color: 'var(--text-2)', marginBottom: 4 }}>From: {m.from}</div>
                                      <div style={{ color: 'var(--text-1)' }}>To: {m.to}</div>
                                  </div>
                              ))}
                          </div>
                      )}
                  </div>
              )}
          </div>
      )}

      {/* --- DUPLICATE DESTROYER VIEW --- */}
      {activeTab === 'duplicates' && (
          <div className="animate-fade-in">
              <div className="card" style={{ padding: 24, marginBottom: 24 }}>
                  <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8, color: 'var(--text-1)' }}>Find Exact Copies</div>
                  <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 24, lineHeight: 1.5 }}>
                      Select a folder to scan for identical files. We use a 100% safe byte-for-byte hashing algorithm (SHA-256) to guarantee files are exact duplicates, even if they have different names.
                  </div>

                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <input 
                          type="text" 
                          readOnly 
                          value={dupPath} 
                          placeholder="No folder selected..." 
                          style={{ flex: 1, padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-base)', color: 'var(--text-1)', fontSize: 14 }}
                      />
                      <button className="btn" onClick={selectDupFolder} style={{ padding: '12px 20px', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                          📁 Browse
                      </button>
                      <button 
                          className="btn" 
                          onClick={runScanDup} 
                          disabled={!dupPath || isScanningDup || isCleaningDup}
                          style={{ padding: '12px 24px', background: 'var(--accent)', color: '#000', border: 'none', fontWeight: 600 }}
                      >
                          {isScanningDup ? <><div className="spinner" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: '#000' }} /> Scanning…</> : '🔍 Scan for Duplicates'}
                      </button>
                  </div>
              </div>

              {/* Duplicates List */}
              {duplicates.length > 0 && (
                  <>
                      {/* Delete Options */}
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
                          
                          <div style={{ flex: 1 }} />
                          
                          <button 
                              className="btn btn-primary" 
                              onClick={cleanDuplicates}
                              disabled={selectedDups.size === 0 || isCleaningDup}
                              style={{ padding: '8px 16px' }}
                          >
                              {isCleaningDup ? 'Destroying...' : `Destroy Selected (${fmtBytes(selectedDupBytes)})`}
                          </button>
                      </div>

                      <div className="table-container">
                          {duplicates.map((group, index) => (
                              <div key={index} style={{ borderBottom: '1px solid var(--border)', padding: '16px 20px' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                                      <div style={{ fontSize: 13, color: 'var(--text-2)', fontWeight: 600 }}>
                                          Duplicate Group {index + 1} <span style={{ opacity: 0.5 }}>({fmtBytes(group.size)} each)</span>
                                      </div>
                                  </div>

                                  {/* Original */}
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', background: 'var(--bg-base)', borderRadius: 6, marginBottom: 8, border: '1px solid var(--border)' }}>
                                      <div style={{ width: 16 }} /> {/* spacer for alignment with checkboxes */}
                                      <span style={{ fontSize: 12, padding: '2px 6px', background: 'var(--accent-dim)', color: 'var(--accent)', borderRadius: 4, fontWeight: 700 }}>ORIGINAL</span>
                                      <div style={{ fontSize: 13, color: 'var(--text-1)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={group.original.path}>
                                          {group.original.path}
                                      </div>
                                      <div style={{ fontSize: 12, color: 'var(--text-3)' }}>
                                          {new Date(group.original.modified).toLocaleDateString()}
                                      </div>
                                  </div>

                                  {/* Copies */}
                                  {group.copies.map(copy => (
                                      <div key={copy.path} 
                                          style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', cursor: 'pointer', borderRadius: 6, background: selectedDups.has(copy.path) ? 'rgba(255, 71, 87, 0.05)' : 'transparent' }}
                                          onClick={() => toggleDupSelection(copy.path)}
                                      >
                                          <input 
                                              type="checkbox" 
                                              className="checkbox" 
                                              checked={selectedDups.has(copy.path)} 
                                              readOnly
                                              style={{ accentColor: 'var(--danger)' }}
                                          />
                                          <span style={{ fontSize: 12, padding: '2px 6px', background: 'var(--danger-dim)', color: 'var(--danger)', borderRadius: 4, fontWeight: 700 }}>COPY</span>
                                          <div style={{ fontSize: 13, color: 'var(--text-2)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={copy.path}>
                                              {copy.path}
                                          </div>
                                      </div>
                                  ))}
                              </div>
                          ))}
                      </div>
                  </>
              )}

              {dupResult && duplicates.length === 0 && (
                  <div className="card animate-fade-in" style={{ padding: 24, background: 'rgba(46, 213, 115, 0.05)', border: '1px solid rgba(46, 213, 115, 0.3)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ fontSize: 32 }}>✨</div>
                        <div>
                            <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--success)' }}>Clean as a whistle!</div>
                            <div style={{ fontSize: 14, color: 'var(--text-2)', marginTop: 4 }}>
                                You successfully destroyed all selected duplicates, freeing up <strong>{fmtBytes(dupResult.freedBytes)}</strong> of disk space.
                            </div>
                        </div>
                    </div>
                </div>
              )}
          </div>
      )}
    </div>
    </ProLock>
  )
}
