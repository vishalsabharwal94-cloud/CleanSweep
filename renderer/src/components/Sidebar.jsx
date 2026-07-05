import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { fmtBytes, diskPct } from '../store/useStore.js'

const NAV_GROUPS = [
  {
    label: 'Main',
    items: [
      { to: '/',           icon: '⚡', label: 'Health Check' },
      { to: '/pc-info',    icon: '💻', label: 'My PC' },
      { to: '/cleaner',    icon: '🧹', label: 'Custom Clean' },
      { to: '/startup',    icon: '🚀', label: 'Performance' },
    ]
  },
  {
    label: 'Tools',
    items: [
      { to: '/uninstaller',icon: '🗑️', label: 'Uninstaller' },
      { to: '/disk',       icon: '💾', label: 'Disk Analyzer' },
      { to: '/data',       icon: '🗂️', label: 'File Organizer' },
      { to: '/privacy',    icon: '🛡️', label: 'Privacy Sweep' },
    ]
  }
]

export default function Sidebar() {
  const diskFree    = useStore(s => s.diskFree)
  const diskTotal   = useStore(s => s.diskTotal)
  const isLowSpace  = useStore(s => s.isLowSpace)
  const recs        = useStore(s => s.recommendations)
  const isPro       = useStore(s => s.isPro)
  const location    = useLocation()

  const pct = diskPct(diskFree, diskTotal)
  const critBadge = recs.filter(r => r.priority === 'critical').length

  return (
    <aside className="sidebar">
      {/* Navigation */}
      <nav className="sidebar-nav" style={{ marginTop: '24px' }}>
        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            <div className="sidebar-section-label">{group.label}</div>
            {group.items.map(({ to, icon, label }) => {
              const showBadge = to === '/' && critBadge > 0
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  <span className="nav-icon">{icon}</span>
                  <span style={{ flex: 1 }}>{label}</span>
                  {showBadge && <span className="nav-badge">{critBadge}</span>}
                </NavLink>
              )
            })}
            <div style={{ height: 12 }}></div>
          </div>
        ))}

        <div className="sidebar-section-label">Options</div>
        <NavLink to="/help" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <span className="nav-icon">💡</span>
          <span>Help & Feedback</span>
        </NavLink>
        <NavLink to="/settings" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <span className="nav-icon">⚙️</span>
          <span>Settings</span>
        </NavLink>
      </nav>

      {/* Logo at bottom left */}
      <div style={{ flex: 1 }} />
      
      {/* Pro Upgrade Button */}
      {!isPro && (
        <div style={{ padding: '0 16px', marginBottom: 16 }}>
          <NavLink 
            to="/gopro"
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '12px 16px',
              borderRadius: 8,
              textDecoration: 'none',
              background: isActive ? 'linear-gradient(135deg, rgba(0, 212, 232, 0.2), rgba(0, 160, 232, 0.2))' : 'linear-gradient(135deg, rgba(0, 212, 232, 0.1), rgba(0, 160, 232, 0.1))',
              border: isActive ? '1px solid var(--brand)' : '1px solid rgba(0, 212, 232, 0.2)',
              color: 'var(--brand)',
              fontWeight: 600,
              transition: 'all 0.2s',
              boxShadow: isActive ? '0 0 12px rgba(0,212,232,0.2)' : 'none'
            })}
          >
            <span style={{ fontSize: 18 }}>💎</span>
            Go Pro
          </NavLink>
        </div>
      )}

      <div className="sidebar-logo" style={{ padding: '0 12px 24px', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img src="/logo.png" width="28" height="28" style={{ borderRadius: 6, objectFit: 'cover' }} alt="Logo" />
          <div className="sidebar-logo-text" style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '-0.02em' }}>CLEANSWEEP</div>
        </div>
      </div>

      {/* Disk Space Widget */}
      <div className="sidebar-footer">
        <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="text-xs text-secondary" style={{ color: 'var(--text-3)' }}>C: Drive</span>
          <span className="text-xs mono" style={{ color: isLowSpace ? 'var(--danger)' : 'var(--text-2)', fontSize: 11 }}>
            {fmtBytes(diskFree)} free
          </span>
        </div>
        <div className="progress-track">
          <div
            className={`progress-fill${pct > 90 ? ' crit' : pct > 75 ? ' warn' : ''}`}
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
          <span className="text-xs" style={{ color: 'var(--text-3)', fontSize: 11 }}>
            {pct}% used
          </span>
          <span className="text-xs mono" style={{ color: 'var(--text-3)', fontSize: 11 }}>
            {fmtBytes(diskTotal)}
          </span>
        </div>
      </div>
    </aside>
  )
}
