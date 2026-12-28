@echo off
setlocal
if not defined BACKEND_PORT set BACKEND_PORT=5050
if not defined FRONTEND_PORT set FRONTEND_PORT=3000
powershell -NoProfile -Command "try { Write-Host 'BACKEND:' (Invoke-RestMethod 'http://127.0.0.1:%BACKEND_PORT%/api/v1/ready' -TimeoutSec 5 | ConvertTo-Json -Compress) } catch { Write-Host 'BACKEND: DOWN'; exit 1 }"
powershell -NoProfile -Command "try { $r = Invoke-WebRequest 'http://127.0.0.1:%FRONTEND_PORT%/' -UseBasicParsing -TimeoutSec 5; Write-Host 'FRONTEND HTTP:' $r.StatusCode } catch { Write-Host 'FRONTEND: DOWN'; exit 1 }"
