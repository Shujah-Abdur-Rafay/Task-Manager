# TaskManagerPro

A modern task management application built with ASP.NET Core Web API backend and React frontend.

## 🏗️ Project Structure

```
TaskManagerPro/
├── TaskManagerPro.sln              # Visual Studio Solution
├── TaskManagerPro.Server/          # ASP.NET Core Web API (Backend)
│   ├── Controllers/                # API Controllers
│   ├── Data/                      # Database Context & Migrations
│   ├── Models/                    # Data Models
│   ├── Services/                  # Business Logic Services
│   ├── Properties/launchSettings.json
│   └── Program.cs                 # Application Entry Point
├── taskmanagerpro.client/         # React Frontend
│   ├── src/                       # React Source Code
│   ├── public/                    # Static Assets
│   ├── package.json               # NPM Dependencies
│   ├── vite.config.ts            # Vite Configuration
│   └── tsconfig.json             # TypeScript Configuration
└── README.md                      # This file
```

## 🚀 Quick Start

### Prerequisites
- Visual Studio 2022 (17.13 or later)
- .NET 9.0 SDK
- Node.js (18+ recommended)

### Running the Application

1. **Open in Visual Studio**
   - Open `TaskManagerPro.sln` in Visual Studio
   - The solution is configured for **multiple startup projects**

2. **Start Development**
   - Press `F5` or click the **Start** button
   - Both backend API and frontend will start automatically:
     - **Backend API**: `https://localhost:7174` (with Swagger UI)
     - **Frontend**: `http://localhost:5173`

3. **Default Login Credentials**
   - **Admin**: `admin@taskmanager.com` / `admin123`
   - **User**: `user@taskmanager.com` / `user123`

## 🔧 Configuration

### Backend Configuration
- **Database**: SQLite (TaskManagerPro.db)
- **API Port**: 7174 (HTTPS), 5129 (HTTP)
- **Swagger**: Available at `/swagger` in development
- **CORS**: Configured for frontend on port 5173

### Frontend Configuration
- **Development Server**: Vite on port 5173
- **API Proxy**: `/api` routes proxied to backend
- **Build Output**: `dist/` folder

## 🛠️ Development Features

### Automatic Startup
- Visual Studio is configured to start both projects simultaneously
- No manual setup required - just press F5!

### Hot Reload
- **Frontend**: Vite provides instant hot reload for React components
- **Backend**: .NET hot reload for API changes

### API Documentation
- Swagger UI available at `https://localhost:7174/swagger`
- Interactive API testing and documentation

## 📦 Technologies Used

### Backend
- ASP.NET Core 9.0 Web API
- Entity Framework Core with SQLite
- JWT Authentication
- Swagger/OpenAPI

### Frontend
- React 19
- TypeScript
- Vite (Build Tool)
- Tailwind CSS
- React Router
- React Query (TanStack Query)
- React Hook Form with Zod validation

## 🔐 Authentication

The application uses JWT-based authentication:
- Tokens are issued by the backend API
- Frontend stores tokens securely
- Protected routes require valid authentication

## 📊 Features

- **User Management**: Admin and regular user roles
- **Project Management**: Create, update, and track projects
- **Task Management**: Organize tasks within projects
- **Dashboard**: Overview of projects and tasks
- **Progress Tracking**: Visual progress indicators
- **Responsive Design**: Works on desktop and mobile

## 🚀 Deployment

### Development
- Both projects start automatically with F5 in Visual Studio
- Database is created automatically on first run

### Production
- Backend: Deploy as ASP.NET Core application
- Frontend: Build with `npm run build` and serve static files
- Database: Configure production database connection string

## 📝 Notes

- The solution is optimized for Visual Studio development
- All necessary configurations are included for seamless development
- Sample data is automatically seeded on first run
- CORS is properly configured for local development
