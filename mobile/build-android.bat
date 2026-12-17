@echo off
title Build iMix Browser Android Installer (.apk)
echo ====================================================
echo   iMix Browser (imix.asia) - Dong goi Android (.apk)
echo ====================================================
cd /d "%~dp0\.."
call npm install --legacy-peer-deps
if errorlevel 1 goto :err
call npm run build
if errorlevel 1 goto :err
cd /d "%~dp0"
call npm install --legacy-peer-deps
if errorlevel 1 goto :err
call npm run prepare:dist
if not exist "android" (
  call npx cap add android
)
call npm run android:assets
call npx cap sync android
cd android
call gradlew.bat assembleDebug
if errorlevel 1 goto :err
mkdir "..\release" 2>nul
copy /Y "app\build\outputs\apk\debug\app-debug.apk" "..\release\iMix-Browser-v2.2.0-Android.apk"
echo.
echo [THANH CONG] File cai dat Android APK da nam trong: mobile\release\iMix-Browser-v2.2.0-Android.apk
explorer "%~dp0release"
pause
exit /b 0
:err
echo.
echo [LOI] Vui long kiem tra da cai Node.js 20+, Java JDK 17+ va Android SDK!
pause
exit /b 1
