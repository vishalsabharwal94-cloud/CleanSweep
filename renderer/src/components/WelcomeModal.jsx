import React, { useState } from 'react'
import { useStore } from '../store/useStore.js'

export default function WelcomeModal() {
  const settings = useStore(s => s.settings)
  const updateSetting = useStore(s => s.updateSetting)
  
  const [slide, setSlide] = useState(0)
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState(null)

  // Only show if the user hasn't seen it and doesn't have an API key set
  if (settings.hasSeenTutorial) return null

  const next = () => setSlide(s => s + 1)
  
  const finish = () => {
    updateSetting('hasSeenTutorial', true)
  }

  const verifyAndSave = async () => {
    if (!apiKeyInput.trim()) {
      next() // allow skip
      return
    }

    setVerifying(true)
    setError(null)
    try {
      const cleanKey = apiKeyInput.trim()
      const res = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { 'Authorization': `Bearer ${cleanKey}` }
      })
      
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error?.message || 'Invalid API Key')
      }
      
      await updateSetting('aiApiKey', cleanKey)
      next()
    } catch(e) {
      setError(`Failed: ${e.message}`)
    }
    setVerifying(false)
  }

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
    }}>
      <div className="card animate-fade-up" style={{ 
        width: 500, minHeight: 350, position: 'relative', overflow: 'hidden',
        display: 'flex', flexDirection: 'column'
      }}>
        
        <div style={{ 
          display: 'flex', width: '300%', transition: 'transform 0.4s var(--ease)',
          transform: `translateX(-${slide * (100/3)}%)`, flex: 1
        }}>
          
          {/* Slide 0 */}
          <div style={{ width: '33.33%', padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🚀</div>
            <h2 style={{ margin: '0 0 16px 0', color: 'var(--text-1)' }}>Welcome to CleanSweep Pro</h2>
            <p style={{ color: 'var(--text-2)', lineHeight: 1.6, margin: 0 }}>
              The ultimate, 100% free PC optimization and uninstallation suite. Say goodbye to leftover files, bloated registries, and confusing PC slowdowns.
            </p>
            <button className="btn btn-primary" onClick={next} style={{ marginTop: 32, padding: '10px 32px' }}>Get Started</button>
          </div>

          {/* Slide 1 */}
          <div style={{ width: '33.33%', padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🧠</div>
            <h2 style={{ margin: '0 0 16px 0', color: 'var(--text-1)' }}>Meet your AI IT Support</h2>
            <p style={{ color: 'var(--text-2)', lineHeight: 1.6, margin: '0 0 24px 0' }}>
              CleanSweep features a powerful AI that can scan your CPU, RAM, and Disk to tell you exactly what is slowing down your PC.
            </p>
            <div style={{ background: 'var(--bg-elevated)', padding: 16, borderRadius: 8, width: '100%', textAlign: 'left', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 8 }}>1. Get a free API key at <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>console.groq.com</a></div>
              <div style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 8 }}>2. Paste it below to activate the AI</div>
              <input 
                type="password" 
                placeholder="gsk_..."
                value={apiKeyInput}
                onChange={e => setApiKeyInput(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', background: 'var(--bg-app)', border: '1px solid var(--border)', color: '#fff', borderRadius: 4, marginTop: 8 }}
              />
            </div>
            {error && <div style={{ color: 'var(--error)', fontSize: 12, marginTop: 12 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <button className="btn" onClick={next} style={{ color: 'var(--text-2)' }}>Skip for now</button>
              <button className="btn btn-primary" onClick={verifyAndSave} disabled={verifying}>
                {verifying ? 'Verifying...' : 'Activate AI'}
              </button>
            </div>
          </div>

          {/* Slide 2 */}
          <div style={{ width: '33.33%', padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✨</div>
            <h2 style={{ margin: '0 0 16px 0', color: 'var(--text-1)' }}>You're all set!</h2>
            <p style={{ color: 'var(--text-2)', lineHeight: 1.6, margin: 0 }}>
              Use the Deep Cleaner to free up space, the Uninstaller to wipe out bloatware, and click the "Ask AI" button anytime you need help.
            </p>
            <button className="btn btn-primary" onClick={finish} style={{ marginTop: 32, padding: '10px 32px' }}>Start Sweeping</button>
          </div>

        </div>

        {/* Dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingBottom: 24, position: 'absolute', bottom: 0, width: '100%' }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{ 
              width: 8, height: 8, borderRadius: '50%', 
              background: slide === i ? 'var(--accent)' : 'var(--border)',
              transition: 'background 0.3s'
            }} />
          ))}
        </div>
      </div>
    </div>
  )
}
