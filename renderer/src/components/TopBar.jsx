import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useStore } from '../store/useStore.js'

const PAGE_META = {
  '/':           { title: 'Dashboard',       sub: 'System overview & AI recommendations' },
  '/uninstaller':{ title: 'Uninstaller',     sub: 'Remove apps & all leftover files' },
  '/cleaner':    { title: 'Deep Cleaner',    sub: 'Remove temp files, caches & junk' },
  '/disk':       { title: 'Disk Analyzer',   sub: 'Visualize what is using your C: drive' },
  '/startup':    { title: 'Startup Manager', sub: 'Control programs that run at boot' },
  '/settings':   { title: 'Settings',        sub: 'Configure CleanSweep behavior' },
}

export default function TopBar({ isAdmin }) {
  const { pathname } = useLocation()
  const meta = PAGE_META[pathname] || { title: 'CleanSweep', sub: '' }
  const [isMax, setIsMax] = useState(false)

  useEffect(() => {
    window.cs?.isMaximized?.().then(setIsMax).catch(() => {})
  }, [])

  return (
    <header className="topbar">
      <div className="topbar-title">
        {meta.title}
      </div>

      <div className="topbar-actions" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '15px', WebkitAppRegion: 'no-drag' }}>
        {!isAdmin && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255, 69, 58, 0.1)',
            padding: '6px 12px', borderRadius: 20, color: '#ff453a', fontSize: 13, fontWeight: 600,
            cursor: 'help'
          }} title="Missing System Permissions. Deep cleans may fail.">
            <span>⚠️</span> Admin Rights Required
          </div>
        )}

        {/* Minimize */}
        <button
          className="win-btn"
          onClick={() => window.cs.minimize()}
          title="Minimize"
          style={{ fontSize: 14 }}
        >
          ─
        </button>
        {/* Maximize/Restore */}
        <button
          className="win-btn"
          onClick={() => window.cs.maximize()}
          title={isMax ? 'Restore' : 'Maximize'}
          style={{ fontSize: 14 }}
        >
          {isMax ? '❐' : '□'}
        </button>
        {/* Close */}
        <button
          className="win-btn win-btn-close"
          onClick={() => window.cs.close()}
          title="Close"
          style={{ fontSize: 16 }}
        >
          ✕
        </button>
      </div>
    </header>
  )
}
