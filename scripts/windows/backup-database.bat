@echo off
setlocal
REM Neha Enterprises — Non-destructive MySQL Backup Script (configure BACKUP_DIR & MYSQLDUMP_BIN)
if not defined BACKUP_DIR set BACKUP_DIR=.\backups
if not defined MYSQLDUMP_BIN set MYSQLDUMP_BIN=mysqldump
if not defined DB_NAME (echo Set DB_NAME before running backup-database.bat & exit /b 1)
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"
for /f %%I in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set TS=%%I
set OUT=%BACKUP_DIR%\%DB_NAME%_%TS%.sql
"%MYSQLDUMP_BIN%" --single-transaction --routines --triggers -h "%DB_HOST%" -P "%DB_PORT%" -u "%DB_BACKUP_USER%" "%DB_NAME%" > "%OUT%" || exit /b 1
echo Backup created: %OUT%
