import React from 'react'
import { fmtBytes } from '../store/useStore.js'
import { motion } from 'framer-motion'

export default function SummaryModal({ successCount, totalCount, freedBytes, deletedItems = [], onClose }) {
  return (
    <div className="modal-overlay">
      <motion.div 
        className="modal-box"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        style={{ textAlign: 'center', padding: '32px 24px' }}
      >
        <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
        <div className="modal-title" style={{ fontSize: 24 }}>Cleanup Complete!</div>
        
        <div className="modal-body" style={{ marginTop: 16, marginBottom: 24, fontSize: 15 }}>
          Successfully uninstalled <strong>{successCount}</strong> out of {totalCount} selected application{totalCount !== 1 ? 's' : ''}.
          
          <div style={{ 
            marginTop: 16, 
            padding: 16, 
            background: 'var(--bg-surface)', 
            borderRadius: 'var(--r-md)',
            border: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8
          }}>
            <div style={{ color: 'var(--text-2)', fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>Total Space Recovered</div>
            <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--success)' }}>
              {freedBytes > 0 ? fmtBytes(freedBytes) : 'Size Unavailable'}
            </div>
            {freedBytes === 0 && (
              <div style={{ fontSize: 12, color: 'var(--text-3)', fontStyle: 'italic' }}>
                (The app's size was not reported by Windows)
              </div>
            )}
          </div>
          
          {deletedItems && deletedItems.length > 0 && (
            <div style={{ marginTop: 16, textAlign: 'left', background: '#000', borderRadius: 'var(--r-md)', border: '1px solid var(--border)', overflow: 'hidden' }}>
              <div style={{ padding: '8px 12px', background: 'var(--bg-surface)', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', borderBottom: '1px solid var(--border)' }}>
                Cleaned Leftover Files & Registry Keys:
              </div>
              <div style={{ padding: 12, maxHeight: 150, overflowY: 'auto', fontSize: 11, color: 'var(--text-3)', fontFamily: 'monospace', lineHeight: 1.5 }}>
                {deletedItems.map(d => (
                  <div key={d.appName} style={{ marginBottom: 8 }}>
                    <div style={{ color: 'var(--text-1)', fontWeight: 600 }}>{d.appName}</div>
                    {d.items.map((item, i) => (
                      <div key={i} style={{ paddingLeft: 8 }}>🗑 {item}</div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="modal-actions" style={{ justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={onClose} style={{ minWidth: 120 }}>Awesome!</button>
        </div>
      </motion.div>
    </div>
  )
}
