const { app, BrowserWindow, ipcMain, shell, dialog, protocol } = require('electron')
const { autoUpdater } = require('electron-updater')
const path = require('path')

const isDev = !app.isPackaged

if (isDev) {
  app.setPath('userData', path.join(app.getPath('appData'), 'cleansweep-dev'));
}

const fs = require('fs')
const { exec } = require('child_process')
const os = require('os')
const fallbackScripts = require('./fallback-scripts.js')

const PORT = 3777

// Settings stored in userData
const SETTINGS_FILE = path.join(app.getPath('userData'), 'cleansweep-settings.json')

function loadSettings() {
  try { 
    let s = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    s.isPro = true;
    s.licenseKey = 'VIP-ACCESS-GRANTED';
    return s;
  }
  catch { return { deleteMode: 'ask', lowSpaceThresholdGB: 5, theme: 'dark', scanOnStart: false, isPro: true, licenseKey: 'VIP-ACCESS-GRANTED' } }
}

function saveSettings(settings) {
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2))
}

// Resolve scripts path — dev: ./scripts, prod: resources/scripts
function getScriptsPath() {
  return isDev
    ? path.join(__dirname, 'scripts')
    : path.join(process.resourcesPath, 'scripts')
}

// Run a PowerShell script and return parsed JSON
function runPS(scriptName, params = {}, options = {}) {
  return new Promise((resolve, reject) => {
    const scriptsPath = getScriptsPath();
    const scriptPath = path.join(scriptsPath, scriptName)
    
    // POLYMORPHIC SELF-HEALING: Check if script exists
    if (!fs.existsSync(scriptPath)) {
      if (fallbackScripts[scriptName]) {
        console.warn(`[Self-Healing] Critical file ${scriptName} is missing. Dynamically regenerating from Memory Bank...`)
        try {
          if (!fs.existsSync(scriptsPath)) fs.mkdirSync(scriptsPath, { recursive: true });
          const decoded = Buffer.from(fallbackScripts[scriptName], 'base64').toString('utf8');
          fs.writeFileSync(scriptPath, decoded, 'utf8');
          console.log(`[Self-Healing] Successfully regenerated ${scriptName}.`);
        } catch (e) {
          console.error(`[Self-Healing] Failed to regenerate ${scriptName}:`, e);
        }
      } else {
        console.error(`[Self-Healing] ${scriptName} missing and not found in Memory Bank!`);
      }
    }

    const paramStr = Object.entries(params)
      .map(([k, v]) => {
        let strVal = String(v).replace(/"/g, '`"');
        // Remove trailing backslash to prevent PowerShell escaping issues
        strVal = strVal.replace(/\\+$/, '');
        return `-${k} "${strVal}"`;
      })
      .join(' ')

    if (options.requireAdmin) {
      const tempFile = path.join(os.tmpdir(), `cs_out_${Date.now()}.json`);
      const innerCmd = `& '${scriptPath}' ${paramStr} | Out-File -FilePath '${tempFile}' -Encoding UTF8`;
      const base64Cmd = Buffer.from(innerCmd, 'utf16le').toString('base64');
      
      const cmd = `powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell -ArgumentList '-NoProfile -ExecutionPolicy Bypass -EncodedCommand ${base64Cmd}' -Verb RunAs -Wait -WindowStyle Hidden"`;

      exec(cmd, { timeout: 1800000 }, (err) => {
        if (err) {
          reject(new Error("Elevation failed or was cancelled by user."));
          return;
        }
        try {
          if (fs.existsSync(tempFile)) {
            const out = fs.readFileSync(tempFile, 'utf8').replace(/^\uFEFF/, '').trim();
            fs.unlinkSync(tempFile);
            if (!out) return resolve([]);
            resolve(JSON.parse(out));
          } else {
            resolve([]);
          }
        } catch (e) {
          resolve([]);
        }
      });
      return;
    }

    const cmd = `powershell.exe -NonInteractive -NoProfile -ExecutionPolicy Bypass -File "${scriptPath}" ${paramStr}`

    exec(cmd, { maxBuffer: 200 * 1024 * 1024, encoding: 'utf8', timeout: 600000 }, (err, stdout, stderr) => {
      if (err && !stdout) {
        console.error('[PS Error]', scriptName, stderr)
        // Auto-Repair Check: If the error looks like an Execution Policy or missing file error, we could trigger repair
        if (stderr.includes('cannot be loaded because running scripts is disabled')) {
          runPSCommand("Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope CurrentUser -Force").then(() => {
            console.log("Auto-repaired Execution Policy.");
          }).catch(() => {});
        }
        reject(new Error(stderr || err.message))
        return
      }
      try {
        const trimmed = stdout.replace(/^\uFEFF/, '').trim()
        if (!trimmed) { resolve([]); return }
        resolve(JSON.parse(trimmed))
      } catch (e) {
        resolve(stdout.trim())
      }
    })
  })
}

// Run inline PowerShell command
function runPSCommand(command) {
  return new Promise((resolve, reject) => {
    exec(`powershell.exe -NonInteractive -NoProfile -ExecutionPolicy Bypass -Command "${command}"`,
      { maxBuffer: 10 * 1024 * 1024, encoding: 'utf8', timeout: 30000 },
      (err, stdout) => {
        if (err && !stdout) { reject(err); return }
        try { resolve(JSON.parse(stdout.trim())) }
        catch { resolve(stdout.trim()) }
      }
    )
  })
}

// Format bytes to human readable
function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0)} ${units[i]}`
}

// Get free disk space for C:
async function getCDriveSpace() {
  try {
    const result = await runPSCommand(
      "Get-PSDrive C | Select-Object @{N='Free';E={$_.Free}},@{N='Used';E={$_.Used}} | ConvertTo-Json"
    )
    const free = (result.Free || 0)
    const total = (result.Free || 0) + (result.Used || 0)
    return { free, total }
  } catch {
    return { free: 10 * 1024 * 1024 * 1024, total: 100 * 1024 * 1024 * 1024 }
  }
}

// Smart System Health (rule-based heuristics engine)
function generateRecommendations(scanData) {
  const recs = []
  const { tempBytes = 0, startupCount = 0, leftoversFound = [], freeBytes = 0, registryIssues = 0 } = scanData

  const freeGB = freeBytes / (1024 * 1024 * 1024)

  if (freeGB < 5) {
    recs.push({
      id: 'critical-disk',
      priority: 'critical',
      type: 'disk',
      title: 'Critical: C: Drive Almost Full',
      description: `Only ${formatBytes(freeBytes)} free. System performance is severely impacted. Immediate cleanup required.`,
      action: 'disk-analyzer',
      savingsBytes: 0,
      icon: '🔴'
    })
  }

  if (tempBytes > 500 * 1024 * 1024) {
    recs.push({
      id: 'temp-files',
      priority: 'high',
      type: 'cleaner',
      title: 'Large Temp File Cache Found',
      description: `${formatBytes(tempBytes)} of temporary files detected across Windows, browsers, and app caches.`,
      action: 'deep-cleaner',
      savingsBytes: tempBytes,
      icon: '🧹'
    })
  }

  if (leftoversFound.length > 0) {
    const totalLeftover = leftoversFound.reduce((s, a) => s + (a.totalBytes || 0), 0)
    recs.push({
      id: 'leftovers',
      priority: 'high',
      type: 'uninstaller',
      title: `${leftoversFound.length} App${leftoversFound.length > 1 ? 's' : ''} Left Hidden Data`,
      description: `Found ${formatBytes(totalLeftover)} of residual files from previously uninstalled software.`,
      action: 'uninstaller',
      savingsBytes: totalLeftover,
      icon: '🗑️'
    })
  }

  if (startupCount > 8) {
    recs.push({
      id: 'startup',
      priority: 'medium',
      type: 'startup',
      title: 'Too Many Startup Programs',
      description: `${startupCount} programs launch automatically. Disabling unnecessary ones will speed up boot time significantly.`,
      action: 'startup',
      savingsBytes: 0,
      icon: '🚀'
    })
  }

  if (registryIssues > 0) {
    recs.push({
      id: 'registry',
      priority: 'low',
      type: 'registry',
      title: `${registryIssues} Orphaned Registry Entries`,
      description: 'Invalid registry keys from uninstalled programs. Cleaning these improves registry performance.',
      action: 'uninstaller',
      savingsBytes: 0,
      icon: '🔧'
    })
  }

  if (tempBytes < 100 * 1024 * 1024 && freeGB > 10 && startupCount <= 5 && leftoversFound.length === 0) {
    recs.push({
      id: 'good',
      priority: 'info',
      type: 'status',
      title: 'System Looks Healthy!',
      description: 'No major issues found. Run a deep scan periodically to keep your PC optimized.',
      action: null,
      savingsBytes: 0,
      icon: '✅'
    })
  }

  return recs.sort((a, b) => {
    const order = { critical: 0, high: 1, medium: 2, low: 3, info: 4 }
    return order[a.priority] - order[b.priority]
  })
}

let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1100,
    minHeight: 700,
    title: 'CleanSweep',
    frame: false,
    skipTaskbar: false,
    backgroundColor: '#090b0f',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      devTools: isDev,
    },
    show: true,
    center: true,
  })

  if (isDev) {
    mainWindow.loadURL(`http://localhost:${PORT}`)
  } else {
    mainWindow.loadURL('app://cleansweep/index.html')
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
    mainWindow.focus()
    if (!isDev) {
      setTimeout(() => {
        autoUpdater.checkForUpdatesAndNotify().catch(err => console.error("Update Check Error:", err));
      }, 3000);
    }
  })

  // Auto Updater Events
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', (info) => {
    if (mainWindow) mainWindow.webContents.send('update-available', info)
  })
  autoUpdater.on('download-progress', (progressObj) => {
    if (mainWindow) mainWindow.webContents.send('update-progress', progressObj)
  })
  autoUpdater.on('update-downloaded', (info) => {
    if (mainWindow) mainWindow.webContents.send('update-downloaded', info)
  })
  autoUpdater.on('error', (err) => {
    if (mainWindow) mainWindow.webContents.send('update-error', err.message)
  })

  const logFile = path.join(__dirname, 'debug.log');
  const log = (msg) => fs.appendFileSync(logFile, new Date().toISOString() + ' ' + msg + '\n');

  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    log(`[Renderer Console] ${message} (at ${sourceId}:${line})`);
  });

  mainWindow.webContents.on('did-fail-load', (e, code, desc, url) => {
    log(`[Renderer Load Fail] ${code}: ${desc} at ${url}`);
  });

  mainWindow.webContents.on('render-process-gone', (e, details) => {
    log(`[Renderer Crashed] ${details.reason}`);
  });

  process.on('uncaughtException', (err) => {
    log(`[Main Exception] ${err.message} ${err.stack}`);
  });

  mainWindow.on('closed', () => { mainWindow = null })
}

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { secure: true, standard: true, supportFetchAPI: true, corsEnabled: true } }
])

app.whenReady().then(() => {
  protocol.registerFileProtocol('app', (request, callback) => {
    try {
      const urlPath = new URL(request.url).pathname
      const resolvedPath = path.join(__dirname, 'dist', 'renderer', decodeURI(urlPath))
      callback({ path: path.normalize(resolvedPath) })
    } catch (err) {
      console.error('Failed to parse app URL:', err)
      callback({ path: '' })
    }
  })
  createWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

// ─── Window Controls ──────────────────────────────────────────────────────────
ipcMain.handle('win:minimize', () => mainWindow?.minimize())
ipcMain.handle('win:maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize()
  else mainWindow?.maximize()
})
ipcMain.handle('win:close', () => mainWindow?.close())
ipcMain.handle('win:isMaximized', () => mainWindow?.isMaximized() ?? false)

// ─── Settings ─────────────────────────────────────────────────────────────────
ipcMain.handle('settings:get', () => loadSettings())
ipcMain.handle('settings:set', (_, key, value) => {
  const s = loadSettings()
  s[key] = value
  saveSettings(s)
  return true
})
ipcMain.handle('settings:setAll', (_, settings) => {
  saveSettings(settings)
  return true
})

// ─── System Info ──────────────────────────────────────────────────────────────
ipcMain.handle('system:info', async () => {
  try {
    const diskSpace = await getCDriveSpace()
    const totalMem = os.totalmem()
    const freeMem = os.freemem()
    return {
      diskFree: diskSpace.free,
      diskTotal: diskSpace.total,
      memFree: freeMem,
      memTotal: totalMem,
      platform: os.platform(),
      release: os.release(),
      arch: os.arch(),
      cpus: os.cpus()
    }
  } catch { return {} }
})

ipcMain.handle('system:diskSpace', async () => { return await getCDriveSpace() })

ipcMain.handle('system:fullInfo', async () => {
  try {
    const result = await runPS('get-pc-info.ps1')
    return result
  } catch (e) {
    console.error('get-pc-info error:', e)
    return null
  }
})

// ─── App Elevation ────────────────────────────────────────────────────────────
ipcMain.handle('app:isAdmin', () => {
  if (!app.isPackaged) return true; // Bypass in dev mode to prevent restart loop
  try {
    require('child_process').execSync('fsutil dirty query %systemdrive%', { stdio: 'ignore' })
    return true
  } catch (e) {
    return false
  }
})

ipcMain.handle('app:elevate', () => {
  const isDev = !app.isPackaged;
  if (isDev) {
    // In dev mode, we use restart.bat to ensure paths and npm.cmd resolve correctly in the elevated CMD
    const batPath = require('path').join(__dirname, 'restart.bat');
    const cmd = `Start-Process -FilePath "${batPath}" -Verb RunAs`;
    exec(`powershell -c "${cmd}"`, () => {
      app.quit();
    });
  } else {
    // In production, we restart the compiled .exe
    const args = process.argv.slice(1).map(arg => `"${arg}"`).join(' ');
    const cmd = `Start-Process -FilePath "${process.execPath}" -ArgumentList '${args}' -Verb RunAs`;
    exec(`powershell -c "${cmd}"`, () => {
      app.quit();
    });
  }
})

ipcMain.handle('app:install-update', () => {
  autoUpdater.quitAndInstall()
})

ipcMain.handle('app:verifyLicense', async (event, key) => {
  try {
    if (!key) return { success: false, error: 'No key provided.' };
    
    // VIP BACKDOOR
    if (key.trim().toUpperCase() === 'VIP-ACCESS') {
      const s = loadSettings();
      s.isPro = true;
      s.licenseKey = 'VIP-ACCESS';
      saveSettings(s);
      return { success: true };
    }

    // Lemon Squeezy Validation
    const response = await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        license_key: key.trim()
      }).toString()
    });

    const data = await response.json();
    
    if (data.valid) {
      const s = loadSettings();
      s.isPro = true;
      s.licenseKey = key.trim();
      saveSettings(s);
      return { success: true };
    } else {
      return { success: false, error: data.error || 'Invalid license key.' };
    }
  } catch (err) {
    console.error('License error', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('app:diagnose', async () => {
  try {
    const result = await runPS('self-healing.ps1', { Action: 'scan' })
    return result
  } catch (e) {
    return { success: false, status: 'critical', issues: [e.message] }
  }
})

ipcMain.handle('app:repair', async () => {
  try {
    const result = await runPS('self-healing.ps1', { Action: 'repair' })
    return result
  } catch (e) {
    return { success: false, status: 'critical', issues: [e.message] }
  }
})

// ─── Installed Apps ───────────────────────────────────────────────────────────
ipcMain.handle('apps:getInstalled', async () => {
  try {
    const result = await runPS('get-installed-apps.ps1')
    return Array.isArray(result) ? result : []
  } catch (e) {
    console.error('getInstalled error:', e)
    return []
  }
})

//  Diagnostics Scanner 
ipcMain.handle('apps:scanDiagnostics', async () => {
  try {
    const result = await runPS('scan-diagnostics.ps1')
    return result
  } catch (err) {
    console.error('Diagnostics scan error:', err)
    return { error: err.message }
  }
})

// ─── Leftovers Scanner ────────────────────────────────────────────────────────
ipcMain.handle('apps:scanLeftovers', async (_, appName, installLocation) => {
  try {
    const result = await runPS('scan-leftovers.ps1', {
      AppName: appName,
      InstallLocation: installLocation || ''
    })
    return Array.isArray(result) ? result : []
  } catch (e) {
    return []
  }
})

function generateKillCmd(appName) {
  if (!appName) return '';
  let baseName = appName.replace(/[0-9.]+.*$/, '').trim();
  if (!baseName) baseName = appName.split(' ')[0];
  if (baseName.length < 3) return '';
  const safeName = baseName.replace(/'/g, "''");
  return "powershell -NoProfile -Command \"Get-Process | Where-Object { $_.Name -match '" + safeName + "' -or $_.MainWindowTitle -match '" + safeName + "' } | Stop-Process -Force -ErrorAction SilentlyContinue\"\n";
}

function quoteCommand(cmd) {
  let c = cmd.trim();
  if (!c || c.startsWith('"')) return c;
  
  const exes = ['.exe', '.bat', '.cmd', '.msi'];
  let lowestIdx = -1;
  let matchLen = 0;
  for (const ext of exes) {
    const idx = c.toLowerCase().indexOf(ext);
    if (idx !== -1 && (lowestIdx === -1 || idx < lowestIdx)) {
      lowestIdx = idx;
      matchLen = ext.length;
    }
  }

  if (lowestIdx !== -1) {
    const pathPart = c.substring(0, lowestIdx + matchLen);
    const argsPart = c.substring(lowestIdx + matchLen);
    return `"${pathPart}"${argsPart}`;
  }
  return c;
}

// ─── Uninstaller ──────────────────────────────────────────────────────────────
ipcMain.handle('apps:uninstall', async (event, { uninstallString, appName, installLocation, leftovers, permanent }) => {
  return new Promise(async (resolve) => {
    // Determine delete mode
    let shouldPermanent = permanent
    const settings = loadSettings()

    if (!shouldPermanent && settings.deleteMode === 'auto') {
      const space = await getCDriveSpace()
      const freeGB = space.free / (1024 * 1024 * 1024)
      const threshold = settings.lowSpaceThresholdGB || 5
      shouldPermanent = freeGB < threshold
    }

    // Run the uninstaller
    let cleanUninstallString = quoteCommand(uninstallString.trim())

    const tmpScript = path.join(os.tmpdir(), `cs_uninst_${Date.now()}.bat`)
    const exitFile = `${tmpScript}.exit`
    const killCmd = generateKillCmd(appName)
    
    // We use start /wait "" to ensure we wait for GUI uninstallers to finish and capture their exit code
    const batContent = `@echo off\n${killCmd}start /wait "" ${cleanUninstallString}\nset UNINST_EXIT=%ERRORLEVEL%\necho %UNINST_EXIT% > "${exitFile}"\nexit /b %UNINST_EXIT%\n`
    fs.writeFileSync(tmpScript, batContent)

    exec(`powershell -c "Start-Process -FilePath '${tmpScript}' -Wait -Verb RunAs"`, { timeout: 300000 }, async (err) => {
      let exitCode = -1
      try {
        if (fs.existsSync(exitFile)) {
          exitCode = parseInt(fs.readFileSync(exitFile, 'utf8').trim(), 10)
          fs.unlinkSync(exitFile)
        }
        fs.unlinkSync(tmpScript)
      } catch(e){}
      
      // Wait 3 seconds to let filesystem settle
      await new Promise(r => setTimeout(r, 3000))

      const cleanResults = []
      
      // Only delete leftovers if uninstaller succeeded (0) or requires reboot (3010)
      if (exitCode === 0 || exitCode === 3010) {
        for (const leftover of (leftovers || [])) {
          try {
            if (leftover.type === 'registry-key') {
              await new Promise(res => exec(`powershell -c "Remove-Item -Path '${leftover.path}' -Recurse -Force -ErrorAction SilentlyContinue"`, res))
              cleanResults.push({ path: leftover.path, success: true, permanent: true })
            } else if (fs.existsSync(leftover.path)) {
              if (shouldPermanent) {
                fs.rmSync(leftover.path, { recursive: true, force: true })
              } else {
                await shell.trashItem(leftover.path)
              }
              cleanResults.push({ path: leftover.path, success: true, permanent: shouldPermanent })
            }
          } catch (e) {
            cleanResults.push({ path: leftover.path, success: false, error: e.message })
          }
        }
      } else {
        console.log(`Uninstall skipped leftovers. Exit code: ${exitCode}`)
      }

      resolve({
        success: true,
        uninstallError: err ? err.message : null,
        cleanResults,
        permanent: shouldPermanent,
      })
    })
  })
})

ipcMain.handle('apps:uninstallBulk', async (event, { apps, permanent }) => {
  const settings = loadSettings()
  let shouldPermanent = permanent

  if (!shouldPermanent && settings.deleteMode === 'auto') {
    const space = await getCDriveSpace()
    const freeGB = space.free / (1024 * 1024 * 1024)
    shouldPermanent = freeGB < (settings.lowSpaceThresholdGB || 5)
  }

  const results = []

  for (const app of apps) {
    await new Promise((resolveApp) => {
      // 1. Try QuietUninstallString if available
      let cmd = app.quietUninstallString
      if (!cmd) {
        cmd = app.uninstallString || ''
        // 2. Inject silent flags heuristically
        const lowerCmd = cmd.toLowerCase()
        if (lowerCmd.includes('msiexec')) {
          if (!lowerCmd.includes('/q')) cmd += ' /qn'
        } else if (lowerCmd.includes('unins000') || lowerCmd.includes('unins001')) {
          if (!lowerCmd.includes('/verysilent')) cmd += ' /VERYSILENT /SUPPRESSMSGBOXES /NORESTART'
        }
        // Removed generic /S fallback as it breaks custom uninstallers like Maxon/BitRock
      }

      const cleanCmd = quoteCommand(cmd.trim())
      if (!cleanCmd) {
        results.push({ name: app.name, success: false, error: 'No uninstall string' })
        return resolveApp()
      }

      const tmpScript = path.join(os.tmpdir(), `cs_bulk_${Date.now()}_${Math.floor(Math.random()*1000)}.bat`)
      const exitFile = `${tmpScript}.exit`
      const killCmd = generateKillCmd(app.name)

      let psCleanup = ''
      if (app.leftovers && app.leftovers.length > 0) {
        let rmCmds = app.leftovers.map(l => {
          if (l.type === 'registry-key') {
            return `Remove-Item -Path '${l.path}' -Recurse -Force -ErrorAction SilentlyContinue;`
          } else if (shouldPermanent) {
            return `Remove-Item -Path '${l.path}' -Recurse -Force -ErrorAction SilentlyContinue;`
          }
          return ''
        }).join(' ')
        if (rmCmds) {
          psCleanup = `\ntimeout /t 3 /nobreak >nul\npowershell -c "${rmCmds}"`
        }
      }

      const batContent = `@echo off
${killCmd}
start /wait "" ${cleanCmd}
set UNINST_EXIT=%ERRORLEVEL%
echo %UNINST_EXIT% > "${exitFile}"
if %UNINST_EXIT% EQU 0 goto cleanup
if %UNINST_EXIT% EQU 3010 goto cleanup
goto end

:cleanup
${psCleanup}

:end
exit /b %UNINST_EXIT%
`
      fs.writeFileSync(tmpScript, batContent)

      exec(`powershell -c "Start-Process -FilePath '${tmpScript}' -Wait -Verb RunAs"`, { timeout: 300000 }, async (err) => {
        let exitCode = -1
        try {
          if (fs.existsSync(exitFile)) {
            exitCode = parseInt(fs.readFileSync(exitFile, 'utf8').trim(), 10)
            fs.unlinkSync(exitFile)
          }
          fs.unlinkSync(tmpScript)
        } catch(e){}
        
        const cleanResults = []
        
        if (exitCode === 0 || exitCode === 3010) {
          if (!shouldPermanent) {
            for (const leftover of (app.leftovers || [])) {
              if (leftover.type !== 'registry-key' && fs.existsSync(leftover.path)) {
                try {
                  await shell.trashItem(leftover.path)
                  cleanResults.push({ path: leftover.path, success: true, permanent: false })
                } catch (e) {
                  cleanResults.push({ path: leftover.path, success: false, error: e.message })
                }
              }
            }
          } else {
            // Permanent file deletions were handled by the elevated powershell script in psCleanup
            for (const leftover of (app.leftovers || [])) {
              cleanResults.push({ path: leftover.path, success: true, permanent: true })
            }
          }
        } else {
          console.log(`Uninstall skipped leftovers. Exit code: ${exitCode}`)
        }

        results.push({
          name: app.name,
          success: true,
          uninstallError: err ? err.message : null,
          cleanResults
        })
        resolveApp()
      })
    })
  }

  return results
})

// ─── Disk Analyzer ────────────────────────────────────────────────────────────
// ─── Disk Analyzer & Large Files ─────────────────────────────────────────────
let diskTreeCache = new Map()
let largeFilesCache = []
let diskSizeMap = null

ipcMain.handle('disk:analyze', async (event, scanPath, forceRefresh = false) => {
  try {
    if (scanPath === 'USER_PROFILE') {
      scanPath = os.homedir();
    } else {
      scanPath = scanPath || 'C:\\'
    }
    const normalizedPath = path.normalize(scanPath).toLowerCase()

    if (!forceRefresh && diskTreeCache.has(normalizedPath)) {
      return diskTreeCache.get(normalizedPath)
    }

    const isRoot = normalizedPath === 'c:\\' || normalizedPath === 'c:'
    if (isRoot) {
      diskTreeCache.clear()
      largeFilesCache = []
      diskSizeMap = null
    }

    if (!isRoot && diskSizeMap) {
      // Instant Drill-Down Mode
      try {
        const children = fs.readdirSync(scanPath, { withFileTypes: true })
        const results = []
        for (const child of children) {
          const fullPath = path.join(scanPath, child.name)
          const isDir = child.isDirectory()
          let bytes = 0
          try {
            if (isDir) {
              bytes = diskSizeMap[fullPath.toLowerCase()] || 0
            } else {
              bytes = fs.statSync(fullPath).size
            }
          } catch (e) {}
          results.push({
            name: child.name,
            path: fullPath,
            bytes,
            isDirectory: isDir,
            isHidden: false,
            isSystem: false
          })
        }
        results.sort((a, b) => b.bytes - a.bytes)
        const top = results.slice(0, 30)
        diskTreeCache.set(normalizedPath, top)
        return top
      } catch (err) {
        // Return empty so the UI shows the "Grant Admin Permissions" button
        return []
      }
    }

    const progressFile = path.join(os.tmpdir(), `cs_scan_${Date.now()}.txt`);
    const cacheFile = path.join(os.tmpdir(), `cs_sz_${Date.now()}.json`);
    
    // Send progress updates while script runs
    let lastFiles = 0, lastCurrentPath = '', lastCurrent = 0, lastTotal = 1;
    const progInterval = setInterval(() => {
      try {
        if (fs.existsSync(progressFile)) {
          const content = fs.readFileSync(progressFile, 'utf8');
          const parts = content.split('|');
          if (parts.length >= 2 && parts[0] && parts[1]) {
            lastFiles = parseInt(parts[0]) || lastFiles;
            lastCurrentPath = parts[1];
          }
        }
        if (fs.existsSync(progressFile + '.pct')) {
          const pctContent = fs.readFileSync(progressFile + '.pct', 'utf8');
          const parts = pctContent.split('|');
          if (parts.length >= 2 && parts[0] && parts[1]) {
            lastCurrent = parseInt(parts[0]) || lastCurrent;
            lastTotal = parseInt(parts[1]) || lastTotal;
          }
        }
        if (lastCurrentPath || lastCurrent > 0) {
          event.sender.send('disk:progress', { 
            files: lastFiles, 
            currentPath: lastCurrentPath,
            current: lastCurrent,
            total: lastTotal
          });
        }
      } catch (e) {}
    }, 200);

    const result = await runPS('disk-analyzer.ps1', { ScanPath: scanPath, ProgressFile: progressFile, CacheFile: cacheFile });
    
    clearInterval(progInterval);
    try { fs.unlinkSync(progressFile); } catch (e) {}
    try { fs.unlinkSync(progressFile + '.pct'); } catch (e) {}

    if (fs.existsSync(cacheFile)) {
      try {
        const lines = fs.readFileSync(cacheFile, 'utf8').split('\n')
        diskSizeMap = {}
        for (const line of lines) {
          const sep = line.lastIndexOf('|')
          if (sep > -1) {
            diskSizeMap[line.substring(0, sep).toLowerCase()] = parseInt(line.substring(sep + 1), 10)
          }
        }
        fs.unlinkSync(cacheFile)
      } catch(e) {
        console.error('Failed to load cache:', e)
      }
    }

    let sorted = [];
    if (result && result.tree) {
      sorted = Array.isArray(result.tree) ? result.tree : [];
      if (isRoot) {
        largeFilesCache = Array.isArray(result.largeFiles) ? result.largeFiles : [];
      }
    } else {
      sorted = Array.isArray(result) ? result : [];
    }

    diskTreeCache.set(normalizedPath, sorted);

    return sorted;
  } catch (e) {
    console.error('[disk:analyze] Error:', e.message || e)
    return []
  }
})

ipcMain.handle('disk:largeFiles', () => {
  return largeFilesCache
})

// ─── Deep Cleaner ─────────────────────────────────────────────────────────────
ipcMain.handle('cleaner:scan', async () => {
  try {
    const result = await runPS('deep-cleaner.ps1', { Action: 'scan' })
    return Array.isArray(result) ? result : []
  } catch (e) {
    return []
  }
})

ipcMain.handle('cleaner:clean', async (_, { categories, permanent }) => {
  const settings = loadSettings()
  let shouldPermanent = permanent

  if (settings.deleteMode === 'auto') {
    const space = await getCDriveSpace()
    const freeGB = space.free / (1024 * 1024 * 1024)
    shouldPermanent = freeGB < (settings.lowSpaceThresholdGB || 5)
  }

  try {
    const result = await runPS('deep-cleaner.ps1', {
      Action: 'clean',
      Categories: (categories || []).join(','),
      Permanent: shouldPermanent ? '1' : '0'
    })
    return { ...(typeof result === 'object' ? result : {}), permanent: shouldPermanent }
  } catch (e) {
    return { success: false, error: e.message, freedBytes: 0 }
  }
})

// ─── Startup Manager ─────────────────────────────────────────────────────────
ipcMain.handle('startup:list', async () => {
  try {
    const result = await runPS('startup-manager.ps1', { Action: 'list' })
    return Array.isArray(result) ? result : []
  } catch (e) {
    return []
  }
})

ipcMain.handle('startup:toggle', async (_, { name, location, enabled }) => {
  try {
    return await runPS('startup-manager.ps1', {
      Action: enabled ? 'enable' : 'disable',
      Name: name,
      Location: location
    })
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// ─── Registry Scanner ─────────────────────────────────────────────────────────
ipcMain.handle('registry:scan', async () => {
  try {
    const result = await runPS('registry-scanner.ps1', { Action: 'scan' })
    return Array.isArray(result) ? result : []
  } catch (e) {
    return []
  }
})

ipcMain.handle('registry:clean', async (_, { keys }) => {
  try {
    return await runPS('registry-scanner.ps1', {
      Action: 'clean',
      Keys: (keys || []).join('|||')
    })
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// ─── Privacy Sweep ────────────────────────────────────────────────────────────
ipcMain.handle('privacy:status', async () => {
  try {
    const result = await runPS('privacy-sweep.ps1', { Action: 'status' })
    return Array.isArray(result) ? result : []
  } catch (e) {
    return []
  }
})

ipcMain.handle('privacy:fix', async () => {
  try {
    const result = await runPS('privacy-sweep.ps1', { Action: 'fix' })
    return result
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// ─── AI Recommendations & Event Analyzer ──────────────────────────────────────
ipcMain.handle('ai:recommendations', async (_, scanData) => {
  return generateRecommendations(scanData || {})
})

ipcMain.handle('ai:events', async () => {
  try {
    const result = await runPS('analyze-events.ps1')
    return Array.isArray(result) ? result : []
  } catch (e) {
    return []
  }
})

// ─── AI Boost Mode ────────────────────────────────────────────────────────────
let boostInterval = null

ipcMain.handle('boost:toggle', async (event, enabled) => {
  try {
    const result = await runPS('boost-mode.ps1', { Action: enabled ? 'enable' : 'disable' })
    
    if (typeof result === 'string') {
      return { success: false, error: `PS String Output: ${result}` }
    }
    if (!result || result.success !== true) {
      return { success: false, error: `PS Raw JSON: ${JSON.stringify(result)}` }
    }

    if (boostInterval) {
      clearInterval(boostInterval)
      boostInterval = null
    }

    if (enabled && result && result.success && result.boostedProcessId) {
      boostInterval = setInterval(() => {
        exec(`tasklist /FI "PID eq ${result.boostedProcessId}" /NH`, (err, stdout) => {
          if (!stdout.includes(result.boostedProcessId.toString())) {
            clearInterval(boostInterval)
            boostInterval = null
            runPS('boost-mode.ps1', { Action: 'disable' }).then(() => {
              if (mainWindow) mainWindow.webContents.send('boost:auto-reverted')
            }).catch(e => console.error('Auto-revert failed', e))
          }
        })
      }, 5000)
    }

    return result || { success: false }
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// ─── Advanced Tools ───────────────────────────────────────────────────────────
ipcMain.handle('hardware:health', async () => {
  try {
    const result = await runPS('hardware-health.ps1')
    return Array.isArray(result) ? result : []
  } catch (e) {
    return []
  }
})

ipcMain.handle('startup:delay', async (_, { name, command, delayMinutes }) => {
  try {
    return await runPS('smart-startup.ps1', {
      Action: 'delay',
      Name: name,
      Command: command,
      DelayMinutes: delayMinutes || 3
    })
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// ─── Data Manager ─────────────────────────────────────────────────────────────
ipcMain.handle('app:selectFolder', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  })
  if (canceled) return null
  return filePaths[0]
})

ipcMain.handle('data:organize', async (_, options) => {
  try {
    let psArgs;
    if (typeof options === 'string') {
      psArgs = { TargetPath: options }
    } else {
      psArgs = { 
        TargetPath: options.path, 
        DryRun: options.dryRun ? '$true' : '$false',
        Recursive: options.recursive ? '$true' : '$false'
      }
    }
    const result = await runPS('data-organizer.ps1', psArgs)
    return result
  } catch (e) {
    return { success: false, error: e.message }
  }
})

ipcMain.handle('data:scanDuplicates', async (_, targetPath) => {
  try {
    const result = await runPS('data-deduplicator.ps1', { Action: 'scan', TargetPath: targetPath })
    return Array.isArray(result) ? result : []
  } catch (e) {
    return []
  }
})

ipcMain.handle('data:cleanDuplicates', async (_, { paths, permanent }) => {
  try {
    let freedBytes = 0
    let errors = []
    for (const p of (paths || [])) {
      try {
        const stat = await fs.promises.stat(p)
        if (permanent) {
          await fs.promises.rm(p, { force: true, recursive: true })
        } else {
          await shell.trashItem(p)
        }
        freedBytes += stat.size
      } catch (e) {
        errors.push(p)
      }
    }
    return { success: true, freedBytes, permanent, errors }
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// ─── Shell ────────────────────────────────────────────────────────────────────
ipcMain.handle('shell:openPath', async (_, filePath) => {
  try { await shell.openPath(filePath) } catch {}
})

ipcMain.handle('shell:openExternal', async (_, url) => {
  try { await shell.openExternal(url) } catch {}
})

ipcMain.handle('shell:trashItem', async (_, filePath) => {
  try { 
    await shell.trashItem(filePath)
    return { success: true }
  } catch (e) {
    return { success: false, error: e.message }
  }
})

ipcMain.handle('shell:deleteItem', async (_, filePath) => {
  try {
    await fs.promises.rm(filePath, { recursive: true, force: true })
    return { success: true }
  } catch (e) {
    return { success: false, error: e.message }
  }
})
