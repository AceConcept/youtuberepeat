@echo off
cd /d "%~dp0"
if not exist "node_modules\" (
  echo Dependencies missing. Running setup first...
  call "%~dp0setup.bat"
  if errorlevel 1 exit /b 1
)
echo Starting YouTube Video Looper...
echo Open http://localhost:3000 in your browser when ready.
echo Press Ctrl+C to stop.
echo.
call npm run dev
pause
