@echo off
title Build iMix Browser Windows Installer (.exe)
echo ====================================================
echo   iMix Browser (imix.asia) - Dong goi Windows (.exe)
echo ====================================================
cd /d "%~dp0\.."
call npm install --legacy-peer-deps
if errorlevel 1 goto :err
call npm run build
if errorlevel 1 goto :err
cd /d "%~dp0"
call npm install --legacy-peer-deps
if errorlevel 1 goto :err
call npm run build:win
if errorlevel 1 goto :err
echo.
echo [THANH CONG] File cai dat iMix Browser .exe da nam trong: electron\release\
explorer "%~dp0release"
pause
exit /b 0
:err
echo.
echo [LOI] Vui long kiem tra da cai Node.js 20+ truoc khi chay!
pause
exit /b 1
