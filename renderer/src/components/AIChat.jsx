import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, fmtBytes } from '../store/useStore.js'

export default function AIChat({ isOpen, onClose }) {
  const navigate = useNavigate()
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I am your CleanSweep AI Assistant. I can analyze your system health and tell you exactly what is safe to delete. How can I help you today?' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  
  const settings = useStore(s => s.settings)
  const diskFree = useStore(s => s.diskFree)
  const diskTotal = useStore(s => s.diskTotal)
  
  const endRef = useRef(null)
  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isOpen])

  async function getSystemContext() {
    let context = `Current System State:\n`
    context += `- C: Drive: ${fmtBytes(diskFree)} free out of ${fmtBytes(diskTotal)}\n`
    
    try {
      const diag = await window.cs.scanDiagnostics()
      if (diag.cpuName) {
        context += `- CPU: ${diag.cpuName} (Load: ${diag.cpuLoad}%)\n`
        context += `- RAM: ${diag.memFreeGB}GB free out of ${diag.memTotalGB}GB\n`
      }
      if (diag.topRamHogs && diag.topRamHogs.length > 0) {
        context += `- Top RAM Hogs: ${diag.topRamHogs.map(p => `${p.Name} (${p.RAM_MB}MB)`).join(', ')}\n`
      }
      if (diag.recentErrors && diag.recentErrors.length > 0) {
        context += `- Recent System Errors: ${diag.recentErrors.map(e => e.Message).join(' | ').substring(0, 100)}\n`
      }
      if (diag.antivirus) {
        context += `- Antivirus: ${diag.antivirus.displayName} (State: ${diag.antivirus.productState})\n`
      }
    } catch(e) {}

    try {
      // Gather some quick app info
      const apps = await window.cs.getInstalledApps()
      if (apps && apps.length > 0) {
        const sorted = apps.sort((a,b) => (b.sizeBytes || 0) - (a.sizeBytes || 0)).slice(0, 10)
        context += `- Top 10 Heaviest Apps:\n`
        sorted.forEach(a => context += `  * ${a.name} (${fmtBytes(a.sizeBytes || 0)}) - Installed: ${a.installDate || 'Unknown'}\n`)
      }
    } catch (e) {}

    return context
  }

  const handleChip = (text) => {
    setInput(text)
  }

  async function sendMessage(e) {
    if (e) e.preventDefault()
    if (!input.trim() || loading) return
    if (!settings.aiApiKey) {
      setMessages(prev => [...prev, 
        { role: 'user', content: input },
        { role: 'assistant', content: '❌ You need to set a Groq API Key in Settings first to use the AI Assistant.' }
      ])
      setInput('')
      return
    }

    const userMsg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setLoading(true)

    try {
      const sysContext = await getSystemContext()
      
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${settings.aiApiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { 
              role: 'system', 
              content: `You are Nexus AI, an elite PC optimization expert built into CleanSweep. You have access to deep system telemetry.
Keep answers extremely concise, practical, and highly technical. Focus on resolving slow performance, clearing disk space, and managing startups.
If you recommend the user uninstalls a specific app, output this JSON block exactly on a new line: {"action": "UNINSTALL", "target": "Exact App Name"}
If you recommend they run a deep junk clean, output: {"action": "DEEP_CLEAN"}
If you recommend they manage startup apps, output: {"action": "STARTUP"}
If you recommend they scan for large files, output: {"action": "DISK_ANALYZER"}` 
            },
            ...messages.map(m => ({ role: m.role, content: m.content })),
            { role: 'user', content: userMsg + `\n\n[SYSTEM CONTEXT: ${sysContext}]` }
          ],
          temperature: 0.2,
          max_tokens: 1024
        })
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error?.message || 'API Error')
      }

      const data = await res.json()
      let reply = data.choices[0].message.content
      
      // Parse for tool actions
      const uninstallMatch = reply.match(/\{"action"\s*:\s*"UNINSTALL".*?\}/)
      if (uninstallMatch) {
        try {
          const action = JSON.parse(uninstallMatch[0])
          reply = reply.replace(uninstallMatch[0], `\n\n👉 **[Click Here to Uninstall ${action.target}]**`)
        } catch(err) {}
      }
      
      const cleanMatch = reply.match(/\{"action"\s*:\s*"DEEP_CLEAN".*?\}/)
      if (cleanMatch) reply = reply.replace(cleanMatch[0], `\n\n👉 **[Click Here to Open Deep Cleaner]**`)

      const startupMatch = reply.match(/\{"action"\s*:\s*"STARTUP".*?\}/)
      if (startupMatch) reply = reply.replace(startupMatch[0], `\n\n👉 **[Click Here to Manage Startups]**`)

      const diskMatch = reply.match(/\{"action"\s*:\s*"DISK_ANALYZER".*?\}/)
      if (diskMatch) reply = reply.replace(diskMatch[0], `\n\n👉 **[Click Here to Open Disk Analyzer]**`)

      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: `❌ Error: ${err.message}` }])
    }
    setLoading(false)
  }

  return (
    <>
      {/* Backdrop */}
      <div 
        onClick={onClose}
        style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', zIndex: 99,
          opacity: isOpen ? 1 : 0, pointerEvents: isOpen ? 'auto' : 'none',
          transition: 'opacity 0.3s ease'
        }} 
      />
      
      {/* Drawer */}
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: 400,
        background: 'rgba(10, 13, 20, 0.95)', backdropFilter: 'blur(20px)',
        borderLeft: '1px solid var(--border)', zIndex: 100,
        display: 'flex', flexDirection: 'column',
        transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
        transition: 'transform 0.4s var(--ease)',
        boxShadow: '-8px 0 32px rgba(0,0,0,0.5)'
      }}>
        <div style={{ padding: '20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 24 }}>🧠</span>
            <div>
              <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--text-1)' }}>CleanSweep AI</div>
              <div style={{ fontSize: 12, color: 'var(--accent)' }}>Powered by Llama 3</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-2)', cursor: 'pointer', fontSize: 24 }}>×</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {messages.map((m, i) => (
            <div key={i} style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              background: m.role === 'user' ? 'var(--accent-dim)' : 'var(--bg-card)',
              border: `1px solid ${m.role === 'user' ? 'var(--accent-glow)' : 'var(--border)'}`,
              padding: '12px 16px', borderRadius: 12, maxWidth: '85%',
              color: 'var(--text-1)',
              lineHeight: 1.5, fontSize: 14, whiteSpace: 'pre-wrap'
            }}>
              {m.content.split('👉 **[').map((part, idx) => {
                if (idx === 0) return <span key={idx}>{part}</span>
                const endIdx = part.indexOf(']**')
                if (endIdx === -1) return <span key={idx}>👉 **[{part}</span>
                const actionText = part.substring(0, endIdx)
                const rest = part.substring(endIdx + 3)
                
                return (
                  <span key={idx}>
                    <button 
                      onClick={() => {
                        onClose()
                        if (actionText.includes('Uninstall')) navigate('/uninstaller')
                        if (actionText.includes('Deep Cleaner')) navigate('/cleaner')
                        if (actionText.includes('Manage Startups')) navigate('/startup')
                        if (actionText.includes('Disk Analyzer')) navigate('/disk')
                      }}
                      style={{
                        display: 'block', marginTop: 12, marginBottom: 8,
                        background: 'var(--accent)', color: '#000', padding: '8px 16px',
                        borderRadius: 6, fontWeight: 600, border: 'none', cursor: 'pointer',
                        width: '100%', textAlign: 'center'
                      }}
                    >
                      {actionText}
                    </button>
                    {rest}
                  </span>
                )
              })}
            </div>
          ))}
          {loading && (
            <div style={{ alignSelf: 'flex-start', padding: '12px 16px', background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)' }}>
              <div className="spinner" style={{ width: 16, height: 16 }} />
            </div>
          )}
          <div ref={endRef} />
        </div>

        {messages.length === 1 && (
          <div style={{ padding: '0 20px 20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button onClick={() => handleChip("Why is my PC running slow?")} style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', padding: '12px', borderRadius: 8, color: 'var(--text-2)', textAlign: 'left', cursor: 'pointer', fontSize: 13, transition: '0.2s', whiteSpace: 'normal', lineHeight: 1.4 }}>
              <div style={{ fontSize: 16, marginBottom: 4 }}>🐌</div>
              Why is my PC running slow?
            </button>
            <button onClick={() => handleChip("Find and remove large hidden files")} style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', padding: '12px', borderRadius: 8, color: 'var(--text-2)', textAlign: 'left', cursor: 'pointer', fontSize: 13, transition: '0.2s', whiteSpace: 'normal', lineHeight: 1.4 }}>
              <div style={{ fontSize: 16, marginBottom: 4 }}>🗄️</div>
              Find large hidden files
            </button>
            <button onClick={() => handleChip("Optimize my gaming performance")} style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', padding: '12px', borderRadius: 8, color: 'var(--text-2)', textAlign: 'left', cursor: 'pointer', fontSize: 13, transition: '0.2s', whiteSpace: 'normal', lineHeight: 1.4 }}>
              <div style={{ fontSize: 16, marginBottom: 4 }}>🎮</div>
              Optimize for gaming
            </button>
            <button onClick={() => handleChip("What apps are slowing my startup?")} style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', padding: '12px', borderRadius: 8, color: 'var(--text-2)', textAlign: 'left', cursor: 'pointer', fontSize: 13, transition: '0.2s', whiteSpace: 'normal', lineHeight: 1.4 }}>
              <div style={{ fontSize: 16, marginBottom: 4 }}>⏱️</div>
              Speed up startup
            </button>
          </div>
        )}

        <div style={{ padding: '20px', borderTop: '1px solid var(--border)' }}>
          <form onSubmit={sendMessage} style={{ display: 'flex', gap: 12 }}>
            <input 
              type="text" 
              value={input} 
              onChange={e => setInput(e.target.value)}
              placeholder="Ask about your PC health..." 
              disabled={loading}
              style={{
                flex: 1, padding: '12px 16px', background: 'var(--bg-card)', 
                border: '1px solid var(--border)', color: '#fff', borderRadius: 8,
                outline: 'none', fontSize: 14
              }}
            />
            <button 
              type="submit" 
              disabled={loading || !input.trim()}
              className="btn"
              style={{ background: 'var(--accent)', color: '#000', padding: '0 20px', fontWeight: 600 }}
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </>
  )
}
