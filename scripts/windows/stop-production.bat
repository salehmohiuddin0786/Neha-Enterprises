@echo off
setlocal
REM Neha Enterprises — Stops ONLY PIDs launched and tracked by start-production.bat
cd /d "%~dp0..\.."
for %%S in (frontend worker backend) do (
  if exist "logs\pids\%%S.pid" (
    set /p PID=<"logs\pids\%%S.pid"
    if defined PID (
      echo Stopping tracked %%S PID %PID%...
      taskkill /PID %PID% /F >nul 2>&1
    )
    del /Q "logs\pids\%%S.pid" >nul 2>&1
  )
)
echo Tracked Neha Enterprises services stopped. Unrelated processes untouched.
