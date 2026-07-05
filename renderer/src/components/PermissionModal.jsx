import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function PermissionModal() {
  const [elevating, setElevating] = React.useState(false)
  const [isOpen, setIsOpen] = React.useState(true)

  const handleElevate = async () => {
    setElevating(true)
    await window.cs.elevate()
    setTimeout(() => {
      setElevating(false)
    }, 5000)
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.6)', zIndex: 9999,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(4px)'
      }}>
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          style={{
            background: 'var(--bg-surface)', padding: 40, borderRadius: 'var(--r-xl)',
            border: '1px solid var(--border)', maxWidth: 460, textAlign: 'center',
            boxShadow: '0 24px 48px rgba(0,0,0,0.4)', position: 'relative'
          }}
        >
          <button 
            onClick={() => setIsOpen(false)}
            style={{
              position: 'absolute', top: 16, right: 16, background: 'transparent',
              border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 24,
              lineHeight: 1
            }}
          >
            ×
          </button>

          <div style={{ 
            width: 72, height: 72, borderRadius: 36, background: 'rgba(255, 69, 58, 0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32,
            margin: '0 auto 20px auto', color: '#ff453a'
          }}>
            🛡️
          </div>

          <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 12 }}>System Permissions Missing</h2>
          
          <p style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 1.6, marginBottom: 24 }}>
            Clean Sweep requires Administrator privileges to perform deep scans, wipe hidden AppData folders, and securely modify the Windows Registry. 
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 32, textAlign: 'left', background: 'var(--bg-base)', padding: 16, borderRadius: 'var(--r-md)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <span style={{ color: '#ff453a', fontSize: 16, marginTop: 2 }}>⚠️</span>
              <span style={{ color: 'var(--text-2)', fontSize: 13 }}>Ghost registry keys cannot be deleted without permission.</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <span style={{ color: '#ff453a', fontSize: 16, marginTop: 2 }}>⚠️</span>
              <span style={{ color: 'var(--text-2)', fontSize: 13 }}>You will receive repeated UAC popups during bulk uninstalls.</span>
            </div>
          </div>

          <button 
            onClick={handleElevate}
            disabled={elevating}
            style={{
              background: 'var(--accent)', color: '#000', border: 'none',
              padding: '14px 24px', borderRadius: 'var(--r-md)', fontSize: 15, fontWeight: 600,
              cursor: elevating ? 'wait' : 'pointer', width: '100%',
              opacity: elevating ? 0.7 : 1, transition: '0.2s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
            }}
          >
            {elevating ? (
              <svg style={{ animation: 'spin 2s linear infinite', width: 18, height: 18 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" strokeOpacity="0.25"/>
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
            ) : 'Grant Permissions & Restart'}
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
