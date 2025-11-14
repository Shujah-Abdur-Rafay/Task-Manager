@echo off
title TaskManagerPro Development Startup
echo.
echo 🚀 Starting TaskManagerPro Development Environment...
echo =================================================
echo.

if not exist "TaskManagerPro.sln" (
    echo ❌ Error: Please run this script from the TaskManagerPro solution directory
    pause
    exit /b 1
)

echo 🔧 Starting Backend API...
start "TaskManagerPro Backend" cmd /k "cd /d "%~dp0TaskManagerPro.Server" && dotnet run --launch-profile https"

echo.
echo ⚛️ Starting Frontend...
timeout /t 3 /nobreak >nul
start "TaskManagerPro Frontend" cmd /k "cd /d "%~dp0taskmanagerpro.client" && npm run dev"

echo.
echo ✅ Both services are starting!
echo.
echo 🌐 Application URLs:
echo Frontend: http://localhost:5173
echo Backend:  https://localhost:7174
echo Swagger:  https://localhost:7174/swagger
echo.
echo 🔐 Default login credentials:
echo Admin: admin@taskmanager.com / admin123
echo User:  user@taskmanager.com / user123
echo.
echo Press any key to close this window...
pause >nul
