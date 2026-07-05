import { create } from 'zustand'

// ─── Utility ──────────────────────────────────────────────────────────────────
export function fmtBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B'
  const u = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(Math.abs(bytes)) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0)} ${u[i]}`
}

export function fmtDate(dateStr) {
  if (!dateStr) return '—'
  try {
    const s = String(dateStr)
    if (s.length === 8) {
      return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
    }
    return new Date(dateStr).toLocaleDateString()
  } catch { return dateStr }
}

export function diskPct(free, total) {
  if (!total) return 0
  return Math.round(((total - free) / total) * 100)
}

// ─── Zustand Store ─────────────────────────────────────────────────────────────
export const useStore = create((set, get) => ({
  // ─── Settings ───────────────────────────────────────────────────────────────
  settings: {
    deleteMode: 'ask',          // 'ask' | 'permanent' | 'recycle' | 'auto'
    lowSpaceThresholdGB: 5,
    hasSeenTutorial: false,
    hasSeenTutorial: false,
  },
  isPro: false,
  licenseKey: null,
  setSettings: (s) => set({ settings: s, isPro: !!s.isPro, licenseKey: s.licenseKey }),
  updateSetting: async (key, value) => {
    const s = { ...get().settings, [key]: value }
    set({ settings: s })
    await window.cs.setSetting(key, value)
  },

  // ─── AI Chat ────────────────────────────────────────────────────────────────
  isChatOpen: false,
  toggleChat: () => set(s => ({ isChatOpen: !s.isChatOpen })),

  // ─── Pro License ────────────────────────────────────────────────────────────
  verifyLicense: async (key) => {
    const res = await window.cs.verifyLicense(key)
    if (res.success) {
      set({ isPro: true, licenseKey: key })
      get().addToast('Pro License Activated! Welcome to CleanSweep Pro.', 'success')
      return true
    } else {
      get().addToast(res.error || 'Invalid License Key', 'error')
      return false
    }
  },

  // ─── AI Boost Mode ──────────────────────────────────────────────────────────
  boostModeEnabled: false,
  boostedAppName: null,
  throttledApps: [],
  setBoostMode: (enabled, appName = null, throttledApps = []) => set({ 
    boostModeEnabled: enabled, 
    boostedAppName: appName,
    throttledApps: throttledApps
  }),

  // ─── System Info ──────────────────────────────────────────────────────────
  systemInfo: null,
  diskFree: 0,
  diskTotal: 0,
  isLowSpace: false,
  loadSystemInfo: async () => {
    const info = await window.cs.getSystemInfo()
    const space = await window.cs.getDiskSpace()
    const freeGB = (space.free || 0) / (1024 ** 3)
    const settings = get().settings
    set({
      systemInfo: info,
      diskFree: space.free || 0,
      diskTotal: space.total || 0,
      isLowSpace: freeGB < (settings.lowSpaceThresholdGB || 5),
    })
  },

  // ─── Installed Apps ─────────────────────────────────────────────────────────
  installedApps: [],
  appsLoading: false,
  loadApps: async () => {
    set({ appsLoading: true })
    try {
      const apps = await window.cs.getInstalledApps()
      set({ installedApps: apps || [] })
    } finally {
      set({ appsLoading: false })
    }
  },

  // ─── Temp / Deep Cleaner ────────────────────────────────────────────────────
  tempCategories: [],
  tempLoading: false,
  loadTempFiles: async () => {
    set({ tempLoading: true })
    try {
      const cats = await window.cs.scanTemp()
      set({ tempCategories: cats || [] })
    } finally {
      set({ tempLoading: false })
    }
  },

  // ─── Startup Items ──────────────────────────────────────────────────────────
  startupItems: [],
  startupLoading: false,
  loadStartupItems: async () => {
    set({ startupLoading: true })
    try {
      const items = await window.cs.getStartupItems()
      set({ startupItems: items || [] })
    } finally {
      set({ startupLoading: false })
    }
  },

  // ─── Registry ───────────────────────────────────────────────────────────────
  registryIssues: [],
  registryLoading: false,
  loadRegistry: async () => {
    set({ registryLoading: true })
    try {
      const issues = await window.cs.scanRegistry()
      set({ registryIssues: issues || [] })
    } finally {
      set({ registryLoading: false })
    }
  },

  // ─── AI Recommendations ─────────────────────────────────────────────────────
  recommendations: [],
  recsLoading: false,
  loadRecommendations: async () => {
    set({ recsLoading: true })
    try {
      const { tempCategories, startupItems, diskFree, registryIssues } = get()
      const tempBytes = tempCategories.reduce((s, c) => s + (c.bytes || 0), 0)
      const recs = await window.cs.getRecommendations({
        tempBytes,
        startupCount: startupItems.length,
        freeBytes: diskFree,
        leftoversFound: [],
        registryIssues: registryIssues.length,
      })
      set({ recommendations: recs || [] })
    } finally {
      set({ recsLoading: false })
    }
  },

  // ─── Toast ──────────────────────────────────────────────────────────────────
  toasts: [],
  addToast: (msg, type = 'info', duration = 3500) => {
    const id = Date.now() + Math.random()
    set(s => ({ toasts: [...s.toasts, { id, msg, type }] }))
    setTimeout(() => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })), duration)
  },
  removeToast: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
}))
