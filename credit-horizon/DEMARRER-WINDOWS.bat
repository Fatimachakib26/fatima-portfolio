@echo off
cd /d "%~dp0"
git rev-parse --is-inside-work-tree >nul 2>&1 && (echo Mise a jour depuis git... & git pull --ff-only)
echo Installation (premiere fois seulement, quelques minutes)...
call npm install
if exist .next rmdir /s /q .next
echo Demarrage : ouvrez http://localhost:3000
start "" http://localhost:3000
call npm run dev
pause
