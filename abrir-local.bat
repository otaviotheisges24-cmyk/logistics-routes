@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ==========================================
echo   Iniciando RotaClientes localmente...
echo   http://localhost:5173
echo ==========================================
echo.

start "" http://localhost:5173
call npm.cmd run dev -- --port 5173
pause
