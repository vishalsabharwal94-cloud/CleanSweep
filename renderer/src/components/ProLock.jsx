import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'

export default function ProLock({ children, featureName = "This feature" }) {
  const isPro = useStore(s => s.isPro)
  const navigate = useNavigate()

  if (isPro) {
    return <>{children}</>
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Blurred background content */}
      <div style={{ 
        position: 'absolute', 
        inset: 0, 
        filter: 'blur(8px) brightness(0.4)',
        pointerEvents: 'none',
        userSelect: 'none'
      }}>
        {children}
      </div>

      {/* Lock Overlay */}
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
        padding: 40,
        textAlign: 'center'
      }}>
        <div style={{
          background: 'linear-gradient(135deg, rgba(20,24,32,0.95), rgba(9,11,15,0.95))',
          border: '1px solid var(--border)',
          borderRadius: 24,
          padding: '48px 64px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          boxShadow: '0 24px 64px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.05)',
          maxWidth: 500
        }}>
          <div style={{ 
            width: 80, 
            height: 80, 
            background: 'rgba(0, 212, 232, 0.1)', 
            borderRadius: '50%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            fontSize: 40,
            marginBottom: 24,
            border: '1px solid rgba(0, 212, 232, 0.2)'
          }}>
            💎
          </div>
          
          <h2 style={{ margin: '0 0 16px 0', fontSize: 28, fontWeight: 700, color: 'var(--text-1)' }}>
            Pro Feature
          </h2>
          
          <p style={{ margin: '0 0 32px 0', fontSize: 16, color: 'var(--text-2)', lineHeight: 1.6 }}>
            {featureName} is exclusive to CleanSweep Pro. Upgrade today to unlock advanced system optimization and data management tools.
          </p>
          
          <button 
            onClick={() => navigate('/gopro')}
            style={{
              background: 'linear-gradient(135deg, #00d4e8, #00a0e8)',
              color: '#000',
              border: 'none',
              padding: '16px 32px',
              borderRadius: 12,
              fontSize: 16,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              boxShadow: '0 4px 16px rgba(0, 212, 232, 0.3)',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            Unlock CleanSweep Pro
            <span style={{ fontSize: 20 }}>→</span>
          </button>
        </div>
      </div>
    </div>
  )
}
