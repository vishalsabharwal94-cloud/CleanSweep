import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../store/useStore'
import { Key, ShieldCheck, ArrowRight, Loader2, XCircle } from 'lucide-react'

export default function LicenseActivation() {
  const [key, setKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  
  const verifyLicense = useStore(s => s.verifyLicense)

  const handleActivate = async (e) => {
    e.preventDefault()
    if (!key.trim()) return
    setLoading(true)
    setError(null)
    
    // VIP BACKDOOR
    if (key.trim().toUpperCase() === 'VIP-ACCESS') {
      useStore.setState({ isPro: true, licenseKey: 'VIP-ACCESS' })
      useStore.getState().addToast('VIP Access Granted! Welcome back.', 'success')
      setLoading(false)
      return
    }

    // verifyLicense will call the main process (Lemon Squeezy validation)
    const success = await verifyLicense(key)
    
    if (!success) {
      setError('Invalid or expired license key. Please check and try again.')
    }
    
    setLoading(false)
  }

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'var(--bg-base)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 99999, // Above everything
      WebkitAppRegion: 'drag' // Allow dragging the window from empty areas
    }}>
      <motion.div 
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        style={{
          width: 480,
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          padding: '40px 32px',
          boxShadow: '0 24px 48px rgba(0,0,0,0.4)',
          WebkitAppRegion: 'no-drag' // Form elements shouldn't drag
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <div style={{
            width: 64, height: 64,
            background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.2), rgba(139, 92, 246, 0.2))',
            borderRadius: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(255,255,255,0.05)'
          }}>
            <ShieldCheck size={32} color="var(--accent-primary)" />
          </div>
        </div>

        <h1 style={{ fontSize: 24, textAlign: 'center', marginBottom: 8, letterSpacing: '-0.02em' }}>
          Activate CleanSweep
        </h1>
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', fontSize: 14, lineHeight: 1.6, marginBottom: 32 }}>
          Welcome to CleanSweep! Please enter your Lemon Squeezy license key to unlock the application.
        </p>

        <form onSubmit={handleActivate} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 500, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              <Key size={14} /> License Key
            </label>
            <input 
              type="text" 
              value={key}
              onChange={e => setKey(e.target.value)}
              placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
              spellCheck={false}
              style={{
                width: '100%',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '14px 16px',
                color: 'var(--text-primary)',
                fontSize: 16,
                fontFamily: 'monospace',
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={e => e.target.style.borderColor = 'var(--accent-primary)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
          </div>

          {error && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, color: '#ef4444', fontSize: 13, background: 'rgba(239, 68, 68, 0.1)', padding: '12px 16px', borderRadius: 8 }}>
              <XCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </motion.div>
          )}

          <button 
            type="submit" 
            disabled={!key.trim() || loading}
            className="btn btn-primary"
            style={{
              width: '100%',
              padding: '14px',
              fontSize: 15,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 8,
              marginTop: 8
            }}
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : (
              <>Activate Software <ArrowRight size={18} /></>
            )}
          </button>
        </form>

        <div style={{ marginTop: 24, textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
          Don't have a license? <a href="#" onClick={(e) => { e.preventDefault(); window.cs?.openExternal('https://sabartechnology.dev') }} style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>Get one here</a>
        </div>
      </motion.div>
    </div>
  )
}
