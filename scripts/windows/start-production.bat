@echo off
setlocal
REM Neha Enterprises — Windows Production Launcher (tracks ONLY owned PIDs; never touches unrelated Node/MySQL)
cd /d "%~dp0..\.."
if not exist logs\pids mkdir logs\pids
node backend\src\config\validateProductionEnv.js || (echo Refusing to start with invalid production config. & exit /b 1)
if not defined BACKEND_PORT set BACKEND_PORT=5050
if not defined FRONTEND_PORT set FRONTEND_PORT=3000

echo Starting Neha Enterprises Backend on 127.0.0.1:%BACKEND_PORT%...
powershell -NoProfile -Command "$p = Start-Process -FilePath node -ArgumentList 'src/server.js' -WorkingDirectory 'backend' -WindowStyle Hidden -RedirectStandardOutput 'logs/backend.out.log' -RedirectStandardError 'logs/backend.err.log' -PassThru; Set-Content -Path 'logs/pids/backend.pid' -Value $p.Id"

echo Starting Neha Enterprises Background Worker...
powershell -NoProfile -Command "$p = Start-Process -FilePath node -ArgumentList 'src/scripts/runWorkers.js' -WorkingDirectory 'backend' -WindowStyle Hidden -RedirectStandardOutput 'logs/worker.out.log' -RedirectStandardError 'logs/worker.err.log' -PassThru; Set-Content -Path 'logs/pids/worker.pid' -Value $p.Id"

echo Starting Neha Enterprises Frontend on 127.0.0.1:%FRONTEND_PORT%...
powershell -NoProfile -Command "$p = Start-Process -FilePath node -ArgumentList 'node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','%FRONTEND_PORT%' -WorkingDirectory '.' -WindowStyle Hidden -RedirectStandardOutput 'logs/frontend.out.log' -RedirectStandardError 'logs/frontend.err.log' -PassThru; Set-Content -Path 'logs/pids/frontend.pid' -Value $p.Id"

echo Services launched. Run health-check.bat to verify readiness.
