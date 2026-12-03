@echo off
cd /d "%~dp0"
echo Installation (premiere fois seulement, quelques minutes)...
call npm install
echo Demarrage : ouvrez http://localhost:3000
start "" http://localhost:3000
call npm run dev
pause
