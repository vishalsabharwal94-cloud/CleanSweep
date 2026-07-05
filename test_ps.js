const { exec } = require('child_process');
exec(`powershell.exe -NonInteractive -NoProfile -ExecutionPolicy Bypass -File "C:\\Users\\visha\\.gemini\\antigravity-ide\\scratch\\CleanSweep\\scripts\\boost-mode.ps1" -Action 'enable'`, (err, stdout, stderr) => {
  console.log("ERR:", err);
  console.log("STDOUT:", stdout);
  console.log("STDERR:", stderr);
});
