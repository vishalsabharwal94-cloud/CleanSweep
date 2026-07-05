import React from 'react'
import { useStore } from '../store/useStore.js'

export default function ChatFAB() {
  const toggleChat = useStore(s => s.toggleChat)
  const isChatOpen = useStore(s => s.isChatOpen)

  if (isChatOpen) return null

  return (
    <button
      onClick={toggleChat}
      style={{
        position: 'fixed',
        bottom: 32,
        right: 32,
        width: 64,
        height: 64,
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #00d4e8, #4e54c8)',
        border: 'none',
        color: '#fff',
        boxShadow: '0 8px 24px rgba(0, 212, 232, 0.4)',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9000, // below modal (9999) but above content
        transition: 'transform 0.2s, box-shadow 0.2s',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = 'scale(1.05)'
        e.currentTarget.style.boxShadow = '0 12px 32px rgba(0, 212, 232, 0.6)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = 'scale(1)'
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 212, 232, 0.4)'
      }}
      title="Ask AI"
    >
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
      </svg>
    </button>
  )
}
