@echo off
cd /d "%~dp0"
echo Installing dependencies (this may take a few minutes)...
call npm install
if errorlevel 1 (
  echo.
  echo npm install failed. Make sure Node.js is installed from https://nodejs.org
  pause
  exit /b 1
)
echo.
echo Setup complete. Double-click start.bat to run the app.
pause
