@echo off
setlocal
cd /d "%~dp0"

echo =======================================================
echo    Starting Smart Resume Screener (Full Stack)
echo =======================================================
echo.

:: Try running with Python runner first
where python >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    python start.py
    goto :end
)

:: Fallback if python is not in PATH
if exist "backend\venv\Scripts\python.exe" (
    backend\venv\Scripts\python.exe start.py
    goto :end
)

echo [ERROR] Python not found in PATH or backend/venv!
echo Please make sure Python is installed and in your PATH.
pause

:end
endlocal
