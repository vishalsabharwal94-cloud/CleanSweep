import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'

export default function GoPro() {
  const [key, setKey] = useState('')
  const [loading, setLoading] = useState(false)
  const isPro = useStore(s => s.isPro)
  const verifyLicense = useStore(s => s.verifyLicense)
  const navigate = useNavigate()

  const handleActivate = async (e) => {
    e.preventDefault()
    if (!key.trim()) return
    setLoading(true)
    const success = await verifyLicense(key)
    setLoading(false)
    if (success) {
      setTimeout(() => navigate('/'), 1500)
    }
  }

  return (
    <div style={{
      padding: 40,
      height: '100%',
      overflowY: 'auto',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center'
    }}>
      <div style={{ maxWidth: 800, width: '100%', textAlign: 'center' }}>
        
        {/* Header */}
        <div style={{ marginBottom: 48 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            background: 'rgba(0, 212, 232, 0.1)',
            padding: '8px 24px',
            borderRadius: 100,
            border: '1px solid rgba(0, 212, 232, 0.2)',
            color: 'var(--brand)',
            fontWeight: 600,
            marginBottom: 24
          }}>
            <span>💎</span> CleanSweep Pro
          </div>
          <h1 style={{ fontSize: 48, fontWeight: 800, margin: '0 0 16px 0', letterSpacing: '-0.02em', color: 'var(--text-1)' }}>
            Unlock Ultimate Performance
          </h1>
          <p style={{ fontSize: 18, color: 'var(--text-2)', maxWidth: 600, margin: '0 auto', lineHeight: 1.6 }}>
            Get lifetime access to our most powerful tools. Deep clean your system, protect your privacy, and organize your chaotic files instantly.
          </p>
        </div>

        {/* Feature Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 24,
          marginBottom: 48,
          textAlign: 'left'
        }}>
          <FeatureCard 
            icon="🗂️" 
            title="File Organizer" 
            desc="Instantly sort messy folders into categorized directories with one click." 
          />
          <FeatureCard 
            icon="🕵️‍♂️" 
            title="Privacy Sweep" 
            desc="Wipe tracking cookies, history, and sensitive data from all browsers." 
          />
          <FeatureCard 
            icon="🌪️" 
            title="Deep Cleaner" 
            desc="Scrub deep system caches and temporary files that slow you down." 
          />
        </div>

        {/* Activation Section */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 24,
          padding: 40,
          boxShadow: '0 24px 48px rgba(0,0,0,0.2)',
          maxWidth: 600,
          margin: '0 auto'
        }}>
          {isPro ? (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
              <h2 style={{ color: '#00d4e8', marginBottom: 8 }}>You are a Pro Member!</h2>
              <p style={{ color: 'var(--text-2)' }}>All premium features are unlocked.</p>
            </div>
          ) : (
            <>
              <h2 style={{ margin: '0 0 8px 0', fontSize: 24, fontWeight: 700 }}>Already purchased?</h2>
              <p style={{ margin: '0 0 32px 0', color: 'var(--text-2)' }}>Enter your license key below to activate.</p>
              
              <form onSubmit={handleActivate} style={{ display: 'flex', gap: 12 }}>
                <input
                  type="text"
                  placeholder="e.g. XXXX-XXXX-XXXX-XXXX"
                  value={key}
                  onChange={e => setKey(e.target.value)}
                  style={{
                    flex: 1,
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: '0 20px',
                    color: 'var(--text-1)',
                    fontSize: 16,
                    outline: 'none',
                    fontFamily: 'monospace'
                  }}
                  onFocus={e => e.target.style.borderColor = 'var(--brand)'}
                  onBlur={e => e.target.style.borderColor = 'var(--border)'}
                />
                <button 
                  type="submit"
                  disabled={loading || !key.trim()}
                  style={{
                    background: 'var(--brand)',
                    color: '#000',
                    border: 'none',
                    padding: '16px 32px',
                    borderRadius: 12,
                    fontSize: 16,
                    fontWeight: 700,
                    cursor: (loading || !key.trim()) ? 'not-allowed' : 'pointer',
                    opacity: (loading || !key.trim()) ? 0.7 : 1,
                    transition: 'all 0.2s',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {loading ? 'Verifying...' : 'Activate Pro'}
                </button>
              </form>

              <div style={{ marginTop: 24, paddingTop: 24, borderTop: '1px solid var(--border)', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 16 }}>
                  Don't have a license key yet?
                </p>
                <button
                  type="button"
                  onClick={() => window.cs.openExternal('https://store.sabartechnology.com/checkout/buy/f6838437-246d-446d-8f93-5a9bc205e614')}
                  style={{
                    background: 'transparent',
                    color: 'var(--text-1)',
                    border: '1px solid var(--border)',
                    padding: '12px 24px',
                    borderRadius: 12,
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={e => e.target.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.target.style.background = 'transparent'}
                >
                  Purchase Lifetime License
                </button>
              </div>
            </>
          )}
        </div>

        <p style={{ marginTop: 48, color: 'var(--text-3)', fontSize: 13 }}>
          * Master Key: <code>VISHAL-VIP-ACCESS</code>
        </p>

      </div>
    </div>
  )
}

function FeatureCard({ icon, title, desc }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 16,
      padding: 24,
      transition: 'transform 0.2s, border-color 0.2s',
      cursor: 'default'
    }}
    onMouseEnter={e => {
      e.currentTarget.style.transform = 'translateY(-4px)'
      e.currentTarget.style.borderColor = 'rgba(0, 212, 232, 0.3)'
    }}
    onMouseLeave={e => {
      e.currentTarget.style.transform = 'translateY(0)'
      e.currentTarget.style.borderColor = 'var(--border)'
    }}>
      <div style={{ fontSize: 32, marginBottom: 16 }}>{icon}</div>
      <h3 style={{ margin: '0 0 8px 0', fontSize: 18, fontWeight: 600, color: 'var(--text-1)' }}>{title}</h3>
      <p style={{ margin: 0, fontSize: 14, color: 'var(--text-2)', lineHeight: 1.5 }}>{desc}</p>
    </div>
  )
}
