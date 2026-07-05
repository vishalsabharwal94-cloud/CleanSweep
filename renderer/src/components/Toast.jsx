import React from 'react'
import { useStore } from '../store/useStore.js'

const ICONS = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' }

export default function Toast() {
  const toasts      = useStore(s => s.toasts)
  const removeToast = useStore(s => s.removeToast)

  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`toast entering ${t.type}`}
          onClick={() => removeToast(t.id)}
          style={{ cursor: 'pointer' }}
        >
          <span style={{ fontSize: 16 }}>{ICONS[t.type] || 'ℹ️'}</span>
          <span style={{ flex: 1 }}>{t.msg}</span>
          <span style={{ color: 'var(--text-3)', fontSize: 12 }}>✕</span>
        </div>
      ))}
    </div>
  )
}
