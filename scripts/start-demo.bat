@echo off
setlocal
cd /d "%~dp0"

set "PORT=4173"
set "URL=http://localhost:%PORT%/"

where node >nul 2>nul
if not errorlevel 1 (
  echo Starting local server with Node.js ...
  start "" "%URL%"
  node serve.mjs
  goto :done
)

where py >nul 2>nul
if not errorlevel 1 goto :python
where python >nul 2>nul
if not errorlevel 1 goto :python
goto :powershell

:python
echo Starting local server with Python ...
start "" "%URL%"
py -3 -m http.server %PORT%
if errorlevel 1 python -m http.server %PORT%
goto :done

:powershell
echo Starting local server with PowerShell ...
start "" "%URL%"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port %PORT%
goto :done

:done
echo.
echo Server stopped. Press any key to exit.
pause >nul
