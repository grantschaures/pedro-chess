@echo off
setlocal
cd /d "%~dp0"
if not exist dist\index.html (
    if not exist node_modules\.bin\vite.cmd (
        call npm.cmd ci
        if errorlevel 1 goto failed
    )
    call npm.cmd run build
    if errorlevel 1 goto failed
)
echo Keep this window open while you practice. Press Ctrl+C to stop the server.
node.exe server.mjs --open
if errorlevel 1 goto failed
exit /b 0

:failed
echo Could not launch Pedro Chess. See README.md for setup instructions.
pause
exit /b 1
