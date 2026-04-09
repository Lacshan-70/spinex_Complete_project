@echo off
setlocal EnableExtensions
title SPINEX launcher
cd /d "%~dp0"

set "BACKEND=%~dp0backend"
set "FRONTEND=%~dp0frontend"
set "CERT_DIR=%~dp0.certs"
set "CERT_SCRIPT=%~dp0tools\generate-localhost-cert.ps1"
set "CERT_FILE=%CERT_DIR%\localhost-cert.pem"
set "KEY_FILE=%CERT_DIR%\localhost-key.pem"

echo.
echo  SPINEX - starting backend and frontend with local HTTPS
echo  Backend:  https://127.0.0.1:8000
echo  Frontend: https://localhost:5173
echo.

if not exist "%CERT_SCRIPT%" (
  echo ERROR: tools\generate-localhost-cert.ps1 not found.
  pause
  exit /b 1
)

if not exist "%CERT_FILE%" (
  powershell -ExecutionPolicy Bypass -File "%CERT_SCRIPT%" -OutputDir "%CERT_DIR%"
  if errorlevel 1 (
    echo ERROR: could not generate localhost TLS certificate.
    pause
    exit /b 1
  )
)

if not exist "%BACKEND%\run_dev.py" (
  echo ERROR: backend\run_dev.py not found. Run this script from the SPINEX project folder.
  pause
  exit /b 1
)

if exist "%BACKEND%\.venv\Scripts\activate.bat" (
  start "SPINEX Backend" cmd /k pushd "%BACKEND%" ^&^& set SPINEX_DEV_HTTPS=1 ^&^& set DEV_SSL_CERT_PATH=%CERT_FILE% ^&^& set DEV_SSL_KEY_PATH=%KEY_FILE% ^&^& call .venv\Scripts\activate.bat ^&^& python run_dev.py
) else (
  start "SPINEX Backend" cmd /k pushd "%BACKEND%" ^&^& set SPINEX_DEV_HTTPS=1 ^&^& set DEV_SSL_CERT_PATH=%CERT_FILE% ^&^& set DEV_SSL_KEY_PATH=%KEY_FILE% ^&^& python run_dev.py
)

REM Brief delay so the backend can bind before the browser hits the proxy
ping -n 3 127.0.0.1 >nul

if not exist "%FRONTEND%\package.json" (
  echo ERROR: frontend\package.json not found.
  pause
  exit /b 1
)

start "SPINEX Frontend" cmd /k pushd "%FRONTEND%" ^&^& set VITE_API_URL= ^&^& set VITE_DEV_HTTPS=true ^&^& set VITE_DEV_SSL_CERT=%CERT_FILE% ^&^& set VITE_DEV_SSL_KEY=%KEY_FILE% ^&^& set VITE_PROXY_TARGET=https://127.0.0.1:8000 ^&^& npm run dev

echo.
echo  Two windows should open: SPINEX Backend and SPINEX Frontend.
echo  If the browser warns about the certificate, run:
echo    powershell -ExecutionPolicy Bypass -File tools\generate-localhost-cert.ps1 -Trust
echo  Close those windows to stop the servers.
echo.
pause
endlocal
