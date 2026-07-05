const { exec } = require('child_process');
exec('powershell.exe -NonInteractive -NoProfile -ExecutionPolicy Bypass -File "C:\\Users\\visha\\.gemini\\antigravity-ide\\scratch\\CleanSweep\\scripts\\boost-mode.ps1" -Action \\'enable\\'', (e, out, err) => {
  console.log('OUT:', out);
  console.log('ERR:', err);
});
