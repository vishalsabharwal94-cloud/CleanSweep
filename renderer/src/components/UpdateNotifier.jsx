import React, { useState, useEffect } from 'react'

export default function UpdateNotifier() {
  const [status, setStatus] = useState(null) // 'available' | 'downloading' | 'ready' | 'error'
  const [progress, setProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (!window.cs) return

    const unsubAvailable = window.cs.on('update-available', (info) => {
      setStatus('available')
    })

    const unsubProgress = window.cs.on('update-progress', (prog) => {
      setStatus('downloading')
      setProgress(prog.percent || 0)
    })

    const unsubDownloaded = window.cs.on('update-downloaded', (info) => {
      setStatus('ready')
    })

    const unsubError = window.cs.on('update-error', (err) => {
      setStatus('error')
      setErrorMsg(err)
      setTimeout(() => setStatus(null), 5000)
    })

    return () => {
      unsubAvailable()
      unsubProgress()
      unsubDownloaded()
      unsubError()
    }
  }, [])

  if (!status) return null

  return (
    <div style={{
      position: 'fixed',
      bottom: 24,
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border)',
      borderRadius: 12,
      padding: '16px 24px',
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
      zIndex: 9999,
      animation: 'fade-up 0.3s ease-out forwards'
    }}>
      <div style={{ fontSize: 24 }}>
        {status === 'ready' ? '🎉' : status === 'error' ? '⚠️' : '⬇️'}
      </div>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-1)' }}>
          {status === 'available' && 'New Update Found'}
          {status === 'downloading' && 'Downloading Update...'}
          {status === 'ready' && 'Update Ready to Install!'}
          {status === 'error' && 'Update Failed'}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4 }}>
          {status === 'downloading' && (
            <div style={{ width: 200, height: 4, background: 'var(--bg-base)', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent)', transition: 'width 0.2s' }} />
            </div>
          )}
          {status === 'ready' && 'A restart is required to apply the update.'}
          {status === 'error' && errorMsg}
        </div>
      </div>
      {status === 'ready' && (
        <button 
          className="btn btn-primary"
          onClick={() => window.cs.installUpdate()}
          style={{ padding: '8px 16px', marginLeft: 8 }}
        >
          Restart Now
        </button>
      )}
    </div>
  )
}
