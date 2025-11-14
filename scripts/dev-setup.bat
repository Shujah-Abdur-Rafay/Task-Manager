@echo off
echo.
echo 🚀 TaskManagerPro Development Setup
echo =====================================
echo.

if not exist "TaskManagerPro.sln" (
    echo ❌ Error: Please run this script from the TaskManagerPro solution directory
    pause
    exit /b 1
)

echo 📦 Installing frontend dependencies...
cd taskmanagerpro.client
call npm install
cd ..

echo.
echo 🔧 Restoring backend packages...
call dotnet restore

echo.
echo 🗄️ Setting up database...
cd TaskManagerPro.Server
call dotnet ef database update
cd ..

echo.
echo ✅ Setup complete!
echo.
echo 🎯 Next steps:
echo 1. Open TaskManagerPro.sln in Visual Studio
echo 2. Press F5 to start both backend and frontend
echo 3. Frontend will open at: http://localhost:5173
echo 4. Backend API docs at: https://localhost:7174/swagger
echo.
echo 🔐 Default login credentials:
echo Admin: admin@taskmanager.com / admin123
echo User:  user@taskmanager.com / user123
echo.
pause
