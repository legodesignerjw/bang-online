@echo off
setlocal
cd /d %~dp0

echo ============================================
echo   Bang! Online - Start
echo ============================================
echo.

set NODE=%~dp0_node\node.exe
set NPM=%~dp0_node\npm.cmd

if not exist "%NODE%" (
    echo [X] Portable Node not found at _node\
    echo     Download Node.js LTS from https://nodejs.org/
    echo     and extract to the "_node" folder, or install system Node.
    pause
    exit /b 1
)

if not exist node_modules (
    echo [1/2] Installing dependencies...
    call "%NPM%" install
    if %errorlevel% neq 0 (
        echo [X] npm install failed.
        pause
        exit /b 1
    )
)

echo [2/2] Server starting at http://localhost:3000
echo.
echo   The browser will open shortly.
echo   Share the URL with friends (via ngrok or LAN).
echo   Close this window to stop the server.
echo.
start "" "http://localhost:3000"
"%NODE%" server/index.js
pause