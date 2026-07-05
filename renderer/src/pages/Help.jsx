import React, { useState } from 'react'

export default function Help() {
  const [feedbackType, setFeedbackType] = useState('bug')
  const [feedbackText, setFeedbackText] = useState('')
  const [name, setName] = useState('')

  const handleSendFeedback = () => {
    if (!feedbackText) return
    const subject = encodeURIComponent(`CleanSweep Beta Feedback: ${feedbackType.toUpperCase()}`)
    const body = encodeURIComponent(`From: ${name || 'Beta Tester'}\n\nFeedback:\n${feedbackText}\n\n--- System Data ---\nOS: Windows\nApp Version: 1.0.0-beta`)
    window.location.href = `mailto:vishal.sabharwal94@gmail.com?subject=${subject}&body=${body}`
  }

  return (
    <div className="page-container animate-slide-in">
      <div className="page-header">
        <h1 className="page-title">Help & Tutorials</h1>
        <p className="page-subtitle">Learn how to maximize CleanSweep or send beta feedback</p>
      </div>

      <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        
        {/* Left Column: Tutorials */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          
          <div className="glass-panel" style={{ padding: 24 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>🗑️</span> Deep Uninstaller Tutorial
            </h2>
            <p style={{ color: 'var(--text-3)', fontSize: 14, lineHeight: 1.6, marginBottom: 12 }}>
              Standard Windows uninstallers leave behind gigabytes of hidden cache files, registry keys, and AppData. CleanSweep's Deep Uninstaller fixes this.
            </p>
            <ul style={{ color: 'var(--text-2)', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 16 }}>
              <li>1. Navigate to the <strong>Uninstaller</strong> tab.</li>
              <li>2. Select any application you wish to remove.</li>
              <li>3. Click <strong>Deep Uninstall</strong>. CleanSweep will run the app's default uninstaller, and then aggressively scan your C: Drive and Registry for hidden leftovers.</li>
              <li>4. Review the leftover files found, and click <strong>Destroy Leftovers</strong> to permanently free up that space!</li>
            </ul>
          </div>

          <div className="glass-panel" style={{ padding: 24 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>🤖</span> AI Connection Guide
            </h2>
            <p style={{ color: 'var(--text-3)', fontSize: 14, lineHeight: 1.6, marginBottom: 12 }}>
              CleanSweep features a powerful AI engine that scans your system metrics and provides personalized optimization scripts.
            </p>
            <ul style={{ color: 'var(--text-2)', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 16 }}>
              <li>1. Go to <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>Google AI Studio</a> and generate a free API key.</li>
              <li>2. Open CleanSweep <strong>Settings</strong>.</li>
              <li>3. Paste your key into the <strong>Gemini API Key</strong> box and save.</li>
              <li>4. Return to the Dashboard and click <strong>Analyze PC</strong> to get customized PowerShell scripts built just for your hardware!</li>
            </ul>
          </div>

          <div className="glass-panel" style={{ padding: 24 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>💎</span> About CleanSweep
            </h2>
            <p style={{ color: 'var(--text-3)', fontSize: 14, lineHeight: 1.6 }}>
              CleanSweep is a premium Windows optimization suite built by <strong>Sabar Technology</strong>. Unlike traditional "PC Cleaners" that use fake registry hacks, CleanSweep utilizes raw, native PowerShell scripts to directly interface with Windows, block telemetry, and safely strip out bloatware.
            </p>
            <div style={{ marginTop: 16, fontSize: 12, color: 'var(--text-4)' }}>
              Version: 1.0.0-beta<br/>
              License: Individual Beta License
            </div>
          </div>

        </div>

        {/* Right Column: Feedback Form */}
        <div className="glass-panel" style={{ padding: 24, height: 'fit-content' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>📬</span> Send Beta Feedback
          </h2>
          <p style={{ color: 'var(--text-3)', fontSize: 13, marginBottom: 24 }}>
            Found a bug? Have an idea for a new feature? Send it directly to the developer!
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>Your Name (Optional)</label>
              <input 
                type="text" 
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="John Doe"
                style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6, color: 'white', outline: 'none' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>Feedback Type</label>
              <select 
                value={feedbackType}
                onChange={e => setFeedbackType(e.target.value)}
                style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6, color: 'white', outline: 'none' }}
              >
                <option value="bug">🐛 Bug Report</option>
                <option value="feature">✨ Feature Request</option>
                <option value="general">💬 General Feedback</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>Message</label>
              <textarea 
                value={feedbackText}
                onChange={e => setFeedbackText(e.target.value)}
                placeholder="Explain what happened or what you'd like to see..."
                rows={6}
                style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6, color: 'white', outline: 'none', resize: 'vertical' }}
              />
            </div>

            <button 
              onClick={handleSendFeedback}
              disabled={!feedbackText}
              style={{
                width: '100%',
                padding: '12px',
                background: feedbackText ? 'var(--accent)' : 'var(--bg-elevated)',
                color: feedbackText ? 'black' : 'var(--text-4)',
                border: 'none',
                borderRadius: 6,
                fontWeight: 700,
                cursor: feedbackText ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s',
                marginTop: 8
              }}
            >
              Open Email & Send
            </button>
            <p style={{ fontSize: 11, color: 'var(--text-4)', textAlign: 'center', marginTop: 4 }}>
              This will securely open your default email client.
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}
