@echo off
title Ruleta Pro - Compilar EXE
cd /d "%~dp0"
echo Compilando Ruleta Pro (.exe)...
echo.
call npm run tauri build
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] La compilacion fallo. Revisa los mensajes anteriores.
    pause
    exit /b %ERRORLEVEL%
)
echo.
echo Compilacion exitosa!
if not exist "%~dp0compartir" mkdir "%~dp0compartir"
copy /Y "%~dp0src-tauri\target\release\tauri-app.exe" "%~dp0compartir\Ruleta Pro.exe" >nul
copy /Y "%~dp0src-tauri\target\release\bundle\nsis\Ruleta Pro_0.1.0_x64-setup.exe" "%~dp0compartir\Ruleta Pro_0.1.0_x64-setup.exe" >nul
echo Carpeta "compartir" actualizada!
explorer "%~dp0compartir"
pause
