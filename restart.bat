@echo off
timeout /t 3 /nobreak
cd /d "%~dp0"
call "C:\Program Files\nodejs\npm.cmd" install
call "C:\Program Files\nodejs\npm.cmd" run dev
pause
