# TaskManagerPro Development Startup Script
# This script starts both backend and frontend simultaneously

Write-Host "🚀 Starting TaskManagerPro Development Environment..." -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green

# Check if we're in the correct directory
if (-not (Test-Path "TaskManagerPro.sln")) {
    Write-Host "❌ Error: Please run this script from the TaskManagerPro solution directory" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Start backend in a new PowerShell window
Write-Host "🔧 Starting Backend API..." -ForegroundColor Yellow
$backendPath = Join-Path $PWD "TaskManagerPro.Server"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$backendPath'; dotnet run --launch-profile https"

# Wait a moment for backend to initialize
Start-Sleep -Seconds 3

# Start frontend in a new PowerShell window
Write-Host "⚛️ Starting Frontend..." -ForegroundColor Yellow
$frontendPath = Join-Path $PWD "taskmanagerpro.client"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$frontendPath'; npm run dev"

Write-Host ""
Write-Host "✅ Both services are starting!" -ForegroundColor Green
Write-Host ""
Write-Host "🌐 Application URLs:" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:5173" -ForegroundColor White
Write-Host "Backend:  https://localhost:7174" -ForegroundColor White
Write-Host "Swagger:  https://localhost:7174/swagger" -ForegroundColor White
Write-Host ""
Write-Host "🔐 Default login credentials:" -ForegroundColor Cyan
Write-Host "Admin: admin@taskmanager.com / admin123" -ForegroundColor White
Write-Host "User:  user@taskmanager.com / user123" -ForegroundColor White
Write-Host ""
Write-Host "Press Enter to close this window..." -ForegroundColor Gray
Read-Host
