const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('cs', {
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
  
  // Window controls
  minimize:    () => ipcRenderer.invoke('win:minimize'),
  maximize:    () => ipcRenderer.invoke('win:maximize'),
  close:       () => ipcRenderer.invoke('win:close'),
  isMaximized: () => ipcRenderer.invoke('win:isMaximized'),

  // Events
  on: (channel, callback) => {
    const validChannels = ['disk:progress', 'boost:auto-reverted', 'update-available', 'update-progress', 'update-downloaded', 'update-error']
    if (validChannels.includes(channel)) {
      const wrapped = (_, data) => callback(data)
      ipcRenderer.on(channel, wrapped)
      return () => ipcRenderer.removeListener(channel, wrapped)
    }
    return () => {}
  },

  // Settings
  getSettings:    ()          => ipcRenderer.invoke('settings:get'),
  setSetting:     (k, v)      => ipcRenderer.invoke('settings:set', k, v),
  setAllSettings: (s)         => ipcRenderer.invoke('settings:setAll', s),

  // System
  isAdmin:            ()          => ipcRenderer.invoke('app:isAdmin'),
  elevate:            ()          => ipcRenderer.invoke('app:elevate'),
  installUpdate:      ()          => ipcRenderer.invoke('app:install-update'),
  verifyLicense:      (key)       => ipcRenderer.invoke('app:verifyLicense', key),
  getSystemInfo:      ()          => ipcRenderer.invoke('system:info'),
  getFullSystemInfo:  ()          => ipcRenderer.invoke('system:fullInfo'),
  getDiskSpace:       ()          => ipcRenderer.invoke('system:diskSpace'),
  scanDiagnostics:    ()          => ipcRenderer.invoke('apps:scanDiagnostics'),

  // Apps / Uninstaller
  getInstalledApps: ()                              => ipcRenderer.invoke('apps:getInstalled'),
  scanLeftovers:    (name, loc)                     => ipcRenderer.invoke('apps:scanLeftovers', name, loc),
  uninstallApp:     (opts)                          => ipcRenderer.invoke('apps:uninstall', opts),
  uninstallBulkApp: (opts)                          => ipcRenderer.invoke('apps:uninstallBulk', opts),

  // Disk Analyzer
  analyzeDisk:  (p)           => ipcRenderer.invoke('disk:analyze', p),

  // Deep Cleaner
  scanTemp:     ()            => ipcRenderer.invoke('cleaner:scan'),
  cleanFiles:   (opts)        => ipcRenderer.invoke('cleaner:clean', opts),

  // Startup Manager
  getStartupItems:  ()        => ipcRenderer.invoke('startup:list'),
  toggleStartup:    (opts)    => ipcRenderer.invoke('startup:toggle', opts),

  // Registry
  scanRegistry:  ()           => ipcRenderer.invoke('registry:scan'),
  cleanRegistry: (opts)       => ipcRenderer.invoke('registry:clean', opts),

  // Privacy
  getPrivacyStatus: ()        => ipcRenderer.invoke('privacy:status'),
  fixPrivacy:       ()        => ipcRenderer.invoke('privacy:fix'),

  // Advanced Tools
  getHardwareHealth:()        => ipcRenderer.invoke('hardware:health'),
  delayStartup:     (opts)    => ipcRenderer.invoke('startup:delay', opts),

  // Self-Healing
  runDiagnostics:   ()        => ipcRenderer.invoke('app:diagnose'),
  repairApp:        ()        => ipcRenderer.invoke('app:repair'),

  // AI & Boost
  toggleBoostMode:    (enabled) => ipcRenderer.invoke('boost:toggle', enabled),
  getRecommendations: (data)  => ipcRenderer.invoke('ai:recommendations', data),
  getAIEvents:        ()      => ipcRenderer.invoke('ai:events'),

  // Data Manager
  selectFolder:       ()            => ipcRenderer.invoke('app:selectFolder'),
  organizeData:       (p)           => ipcRenderer.invoke('data:organize', p),
  scanDuplicates:     (p)           => ipcRenderer.invoke('data:scanDuplicates', p),
  cleanDuplicates:    (opts)        => ipcRenderer.invoke('data:cleanDuplicates', opts),

  // Shell
  openPath: (p)               => ipcRenderer.invoke('shell:openPath', p),
  openExternal: (url)         => ipcRenderer.invoke('shell:openExternal', url),
  trashItem: (p)              => ipcRenderer.invoke('shell:trashItem', p),
  deleteItem: (p)             => ipcRenderer.invoke('shell:deleteItem', p),
})
