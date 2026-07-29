@echo off
title VideoFrame Studio — Production Server
color 0A

echo ========================================================
echo         VideoFrame Studio - Production Launcher
echo ========================================================
echo.

cd /d "%~dp0"

IF NOT EXIST "node_modules" (
    echo [1/3] Installing dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] npm install failed. Please check Node.js installation.
        pause
        exit /b %errorlevel%
    )
) ELSE (
    echo [1/3] Dependencies verified.
)

echo.
echo [2/3] Building production assets...
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Production build failed.
    pause
    exit /b %errorlevel%
)

echo.
echo [3/3] Starting Production Server with COOP/COEP headers...
echo.
echo  ========================================================
echo   Server running at: http://localhost:4173
echo   (Press Ctrl+C to stop the server)
echo  ========================================================
echo.

call npm run preview -- --host --port 4173

pause
