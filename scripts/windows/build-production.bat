@echo off
setlocal
REM Neha Enterprises — Windows Production Build (explicit invocation only)
cd /d "%~dp0..\.."
echo [1/3] Validating production environment...
node backend\src\config\validateProductionEnv.js || exit /b 1
echo [2/3] Installing production dependencies (lockfile clean)...
call npm ci || exit /b 1
echo [3/3] Building Next.js production bundle...
set NEXT_PUBLIC_AUTH_MODE=backend
call npm run build || exit /b 1
echo Build completed cleanly.
