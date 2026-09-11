import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useStore, fmtBytes, diskPct } from '../store/useStore.js'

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
      { to: '/large-files',icon: '📦', label: 'Large Files' },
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

  const MotionNavLink = motion(NavLink)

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
                <MotionNavLink
                  key={to}
                  to={to}
                  whileTap={{ scale: 0.97 }}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  <span className="nav-icon">{icon}</span>
                  <span style={{ flex: 1 }}>{label}</span>
                  {showBadge && <span className="nav-badge">{critBadge}</span>}
                </MotionNavLink>
              )
            })}
            <div style={{ height: 12 }}></div>
          </div>
        ))}

        <div className="sidebar-section-label">Options</div>
        <MotionNavLink to="/help" whileTap={{ scale: 0.97 }} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <span className="nav-icon">💡</span>
          <span>Help & Feedback</span>
        </MotionNavLink>
        <MotionNavLink to="/settings" whileTap={{ scale: 0.97 }} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <span className="nav-icon">⚙️</span>
          <span>Settings</span>
        </MotionNavLink>
      </nav>

      {/* Logo at bottom left */}
      <div style={{ flex: 1 }} />
      
      {/* Pro Upgrade Button */}
      {!isPro && (
        <div style={{ padding: '0 16px', marginBottom: 16 }}>
          <MotionNavLink 
            to="/gopro"
            whileTap={{ scale: 0.97 }}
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
              transition: 'background 0.2s, box-shadow 0.2s',
              boxShadow: isActive ? '0 0 12px rgba(0,212,232,0.2)' : 'none'
            })}
          >
            <span style={{ fontSize: 18 }}>💎</span>
            Go Pro
          </MotionNavLink>
        </div>
      )}

      <NavLink to="/" className="sidebar-logo" style={{ padding: '0 12px 24px', justifyContent: 'center', textDecoration: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ position: 'relative' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'var(--accent)', filter: 'blur(10px)', opacity: 0.6, borderRadius: '50%', animation: 'pulse 2s infinite' }} />
            <img src="/logo.png" width="32" height="32" style={{ borderRadius: 8, objectFit: 'cover', position: 'relative', zIndex: 1, border: '1px solid rgba(255,255,255,0.2)' }} alt="Logo" />
          </div>
          <div className="sidebar-logo-text" style={{ fontSize: '20px', fontWeight: 800, letterSpacing: '1px', textShadow: '0 0 10px var(--accent-glow)', color: '#fff' }}>CLEANSWEEP</div>
        </div>
      </NavLink>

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
