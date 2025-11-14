# TaskManagerPro Development Setup Script
# This script helps set up the development environment

Write-Host "🚀 TaskManagerPro Development Setup" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Green

# Check if we're in the correct directory
if (-not (Test-Path "TaskManagerPro.sln")) {
    Write-Host "❌ Error: Please run this script from the TaskManagerPro solution directory" -ForegroundColor Red
    exit 1
}

Write-Host "📦 Installing frontend dependencies..." -ForegroundColor Yellow
Set-Location "taskmanagerpro.client"
npm install
Set-Location ".."

Write-Host "🔧 Restoring backend packages..." -ForegroundColor Yellow
dotnet restore

Write-Host "🗄️ Setting up database..." -ForegroundColor Yellow
Set-Location "TaskManagerPro.Server"
dotnet ef database update
Set-Location ".."

Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "🎯 Next steps:" -ForegroundColor Cyan
Write-Host "1. Open TaskManagerPro.sln in Visual Studio" -ForegroundColor White
Write-Host "2. Press F5 to start both backend and frontend" -ForegroundColor White
Write-Host "3. Frontend will open at: http://localhost:5173" -ForegroundColor White
Write-Host "4. Backend API docs at: https://localhost:7174/swagger" -ForegroundColor White
Write-Host ""
Write-Host "🔐 Default login credentials:" -ForegroundColor Cyan
Write-Host "Admin: admin@taskmanager.com / admin123" -ForegroundColor White
Write-Host "User:  user@taskmanager.com / user123" -ForegroundColor White
