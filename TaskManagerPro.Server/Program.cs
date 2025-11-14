using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using TaskManagerPro.Server.Data;
using TaskManagerPro.Server.Services;

namespace TaskManagerPro.Server
{
    public class Program
    {
        public static void Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            // Add services to the container.
            builder.Services.AddDbContext<AppDbContext>(options =>
                options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection")));

            // Add custom services
            builder.Services.AddScoped<IJwtService, JwtService>();
            builder.Services.AddScoped<IPasswordService, PasswordService>();

            // Add JWT Authentication
            var jwtKey = builder.Configuration["Jwt:SecretKey"] ?? "TaskManagerPro_Super_Secret_Key_2024_Very_Long_And_Secure";
            var key = Encoding.ASCII.GetBytes(jwtKey);

            builder.Services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.RequireHttpsMetadata = false;
                options.SaveToken = true;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(key),
                    ValidateIssuer = true,
                    ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "TaskManagerPro",
                    ValidateAudience = true,
                    ValidAudience = builder.Configuration["Jwt:Audience"] ?? "TaskManagerPro_Users",
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero
                };
            });

            builder.Services.AddAuthorization();

            builder.Services.AddControllers();

            // Add CORS
            builder.Services.AddCors(options =>
            {
                options.AddPolicy("AllowFrontend", policy =>
                {
                    policy.WithOrigins("http://localhost:5173", "https://localhost:5173", "http://localhost:62669", "https://localhost:62669")
                          .AllowAnyHeader()
                          .AllowAnyMethod()
                          .AllowCredentials();
                });
            });

            // Swagger configuration
            builder.Services.AddEndpointsApiExplorer();
            builder.Services.AddSwaggerGen();

            var app = builder.Build();

            app.UseDefaultFiles();
            app.MapStaticAssets();

            // Swagger UI only in development
            if (app.Environment.IsDevelopment())
            {
                app.UseSwagger();
                app.UseSwaggerUI();
            }

            app.UseHttpsRedirection();

            // Use CORS
            app.UseCors("AllowFrontend");

            // Use Authentication & Authorization
            app.UseAuthentication();
            app.UseAuthorization();

            app.MapControllers();

            app.MapFallbackToFile("/index.html");

            // Ensure database is created and seeded
            using (var scope = app.Services.CreateScope())
            {
                var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var passwordService = scope.ServiceProvider.GetRequiredService<IPasswordService>();

                context.Database.EnsureCreated();

                // Seed default admin user if no users exist
                if (!context.Users.Any())
                {
                    var adminUser = new TaskManagerPro.Server.Models.User
                    {
                        FirstName = "Admin",
                        LastName = "User",
                        Email = "admin@taskmanager.com",
                        PasswordHash = passwordService.HashPassword("admin123"),
                        Role = TaskManagerPro.Server.Models.UserRole.Admin,
                        CreatedAt = DateTime.UtcNow,
                        IsActive = true
                    };

                    var regularUser = new TaskManagerPro.Server.Models.User
                    {
                        FirstName = "John",
                        LastName = "Doe",
                        Email = "user@taskmanager.com",
                        PasswordHash = passwordService.HashPassword("user123"),
                        Role = TaskManagerPro.Server.Models.UserRole.User,
                        CreatedAt = DateTime.UtcNow,
                        IsActive = true
                    };

                    context.Users.AddRange(adminUser, regularUser);
                    context.SaveChanges();

                    // Create sample projects
                    var project1 = new TaskManagerPro.Server.Models.Project
                    {
                        Name = "Mobile App Development",
                        Description = "Develop a mobile application for task management",
                        StartDate = DateTime.Today.AddDays(1), // Tomorrow
                        EndDate = DateTime.Today.AddDays(30), // 30 days from today
                        Status = TaskManagerPro.Server.Models.ProjectStatus.Planning,
                        CreatedAt = DateTime.UtcNow
                    };

                    var project2 = new TaskManagerPro.Server.Models.Project
                    {
                        Name = "Website Redesign",
                        Description = "Redesign company website with modern UI/UX",
                        StartDate = DateTime.Today.AddDays(5), // 5 days from today
                        EndDate = DateTime.Today.AddDays(45), // 45 days from today
                        Status = TaskManagerPro.Server.Models.ProjectStatus.Planning,
                        CreatedAt = DateTime.UtcNow
                    };

                    context.Projects.AddRange(project1, project2);
                    context.SaveChanges();

                    Console.WriteLine("Default users created:");
                    Console.WriteLine("Admin: admin@taskmanager.com / admin123");
                    Console.WriteLine("User: user@taskmanager.com / user123");
                    Console.WriteLine("Sample projects created:");
                    Console.WriteLine($"1. {project1.Name} ({project1.StartDate:yyyy-MM-dd} to {project1.EndDate:yyyy-MM-dd})");
                    Console.WriteLine($"2. {project2.Name} ({project2.StartDate:yyyy-MM-dd} to {project2.EndDate:yyyy-MM-dd})");
                }
            }

            app.Run();
        }


    }
}
