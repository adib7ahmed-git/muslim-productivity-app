@echo off
rem Starts the app and opens it in the browser. Used by the desktop shortcut.
title Muslim Productivity App
cd /d "%~dp0"
set "PATH=%ProgramFiles%\nodejs;%PATH%"
set "NEXT_TELEMETRY_DISABLED=1"
set "APP_URL=http://localhost:3000"

rem Already running? Just open it.
curl.exe -s -o nul --max-time 5 %APP_URL%
if not errorlevel 1 (
  start "" %APP_URL%
  exit /b 0
)

echo.
echo   Starting your app. It will open in your browser in a few seconds.
echo   Keep this window open while you use the app. Close it to stop the app.
echo.

rem Wait in the background until the app answers, then open the browser.
start "" /b powershell.exe -NoProfile -Command "for($i=0;$i -lt 60;$i++){try{$null=Invoke-WebRequest $env:APP_URL -UseBasicParsing -TimeoutSec 30;Start-Process $env:APP_URL;break}catch{Start-Sleep 1}}"

call npm.cmd run dev

echo.
echo   The app has stopped.
pause
