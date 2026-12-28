@echo off
call "%~dp0stop-production.bat"
timeout /t 2 /nobreak >nul
call "%~dp0start-production.bat"
