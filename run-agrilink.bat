@echo off
setlocal
cd /d "%~dp0agrilink-frontend\settings"
if not exist node_modules\vite\bin\vite.js (
  echo Frontend dependencies missing. Run npm install in agrilink-frontend\settings first.
  pause
  exit /b 1
)
call npm run build
if errorlevel 1 exit /b 1
cd /d "%~dp0spring-backend"
if "%DB_USERNAME%"=="" set DB_USERNAME=root
 echo Starting AgriLink. Keep this window open while using the app.
call mvn spring-boot:run
pause
