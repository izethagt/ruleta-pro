@echo off
title Ruleta Pro - Modo Desarrollo
cd /d "%~dp0"
echo Iniciando Ruleta Pro en modo desarrollo...
echo (Cierra esta ventana o presiona Ctrl+C para detener)
echo.
call npm run tauri dev
pause
