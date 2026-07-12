import React, { useEffect, Component } from 'react'
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Sidebar   from './components/Sidebar.jsx'
import TopBar    from './components/TopBar.jsx'
import Toast     from './components/Toast.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Uninstaller from './pages/Uninstaller.jsx'
import DeepCleaner from './pages/DeepCleaner.jsx'
import DiskAnalyzer from './pages/DiskAnalyzer.jsx'
import StartupManager from './pages/StartupManager.jsx'
import PrivacySweep from './pages/PrivacySweep.jsx'
import PCInfo from './pages/PCInfo.jsx'
import LargeFiles from './pages/LargeFiles.jsx'
import Settings  from './pages/Settings.jsx'
import Help      from './pages/Help.jsx'
import DataManager from './pages/DataManager.jsx'
import AIChat    from './components/AIChat.jsx'
import WelcomeModal from './components/WelcomeModal.jsx'
import ChatFAB from './components/ChatFAB.jsx'
import PermissionModal from './components/PermissionModal.jsx'
import UpdateNotifier from './components/UpdateNotifier.jsx'
import GoPro from './pages/GoPro.jsx'
import LicenseActivation from './components/LicenseActivation.jsx'
import { useStore } from './store/useStore.js'

// ── Error Boundary ────────────────────────────────────────────────────────────
class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(e) { return { error: e } }
  render() {
    if (this.state.error) {
      return (
        <div style={{
          display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
          height:'100vh', background:'#090b0f', color:'#e8ecf4', gap:16, padding:40
        }}>
          <div style={{ fontSize:48 }}>⚠️</div>
          <div style={{ fontSize:20, fontWeight:700 }}>CleanSweep crashed</div>
          <div style={{ fontSize:13, color:'#8b96aa', maxWidth:400, textAlign:'center', lineHeight:1.6 }}>
            {this.state.error?.message || 'An unexpected error occurred.'}
          </div>
          <button
            onClick={() => this.setState({ error: null })}
            style={{ marginTop:8, padding:'10px 24px', background:'#00d4e8', color:'#000',
              border:'none', borderRadius:8, cursor:'pointer', fontWeight:600 }}
          >
            Try Again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/"            element={<Dashboard />} />
        <Route path="/pc-info"     element={<PCInfo />} />
        <Route path="/uninstaller" element={<Uninstaller />} />
        <Route path="/cleaner"     element={<DeepCleaner />} />
        <Route path="/disk"        element={<DiskAnalyzer />} />
        <Route path="/large-files" element={<LargeFiles />} />
        <Route path="/startup"     element={<StartupManager />} />
        <Route path="/privacy"     element={<PrivacySweep />} />
        <Route path="/data"        element={<DataManager />} />
        <Route path="/settings"    element={<Settings />} />
        <Route path="/help"        element={<Help />} />
        <Route path="/gopro"       element={<GoPro />} />
        <Route path="*"            element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  )
}

export default function App() {
  const loadSystemInfo = useStore(s => s.loadSystemInfo)
  const setSettings    = useStore(s => s.setSettings)
  const isChatOpen     = useStore(s => s.isChatOpen)
  const toggleChat     = useStore(s => s.toggleChat)
  const isPro          = useStore(s => s.isPro)
  const [isAdmin, setIsAdmin] = React.useState(true) // assume true until checked to prevent flash
  const [initDone, setInitDone] = React.useState(false)

  useEffect(() => {
    if (!window.cs) {
      console.warn('window.cs not available — running outside Electron?')
      setInitDone(true)
      return
    }
    ;(async () => {
      try {
        const adminStatus = await window.cs.isAdmin()
        setIsAdmin(adminStatus)
        const s = await window.cs.getSettings()
        if (s) setSettings(s)
        await loadSystemInfo()
      } catch (e) {
        console.warn('Init error:', e)
      } finally {
        setInitDone(true)
      }
    })()
  }, [])

  if (!initDone) {
    return <div style={{ height: '100vh', background: 'var(--bg-base)' }} />
  }

  return (
    <HashRouter>
      <div className="app-shell">
        <Sidebar isAdmin={isAdmin} />
        <div className="main-content">
          <TopBar isAdmin={isAdmin} />
          <AnimatedRoutes />
        </div>
        <Toast />
        <AIChat isOpen={isChatOpen} onClose={toggleChat} />
        <ChatFAB />
        <WelcomeModal />
        {!isAdmin && <PermissionModal />}
        <UpdateNotifier />
      </div>
    </HashRouter>
  )
}
