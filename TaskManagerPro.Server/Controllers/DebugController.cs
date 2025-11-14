using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using TaskManagerPro.Server.Data;
using TaskManagerPro.Server.Models;
using TaskManagerPro.Server.Services;
using TaskStatus = TaskManagerPro.Server.Models.TaskStatus;

namespace TaskManagerPro.Server.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class DebugController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IPasswordService _passwordService;

        public DebugController(AppDbContext context, IPasswordService passwordService)
        {
            _context = context;
            _passwordService = passwordService;
        }

        [HttpGet("database")]
        public async Task<ActionResult<object>> GetDatabaseInfo()
        {
            var tasks = await _context.Tasks
                .Include(t => t.Project)
                .Include(t => t.AssignedToUser)
                .ToListAsync();

            var users = await _context.Users.ToListAsync();
            var projects = await _context.Projects.ToListAsync();

            return Ok(new
            {
                TasksCount = tasks.Count,
                UsersCount = users.Count,
                ProjectsCount = projects.Count,
                Tasks = tasks.Select(t => new
                {
                    Id = t.Id,
                    Title = t.Title,
                    AssignedToUserId = t.AssignedToUserId,
                    AssignedToUser = t.AssignedToUser?.Email,
                    ProjectId = t.ProjectId,
                    Project = t.Project?.Name,
                    Status = t.Status.ToString(),
                    Priority = t.Priority.ToString()
                }),
                Users = users.Select(u => new
                {
                    Id = u.Id,
                    Email = u.Email,
                    Role = u.Role.ToString(),
                    IsActive = u.IsActive
                }),
                Projects = projects.Select(p => new
                {
                    Id = p.Id,
                    Name = p.Name,
                    Status = p.Status.ToString()
                })
            });
        }

        [HttpPost("seed-test-data")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<object>> SeedTestData()
        {
            try
            {
                // Create test user if not exists
                var testUser = await _context.Users.FirstOrDefaultAsync(u => u.Email == "testuser@example.com");
                if (testUser == null)
                {
                    testUser = new User
                    {
                        FirstName = "Test",
                        LastName = "User",
                        Email = "testuser@example.com",
                        PasswordHash = _passwordService.HashPassword("test123"),
                        Role = UserRole.User,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.Users.Add(testUser);
                    await _context.SaveChangesAsync();
                }

                // Create test project if not exists
                var testProject = await _context.Projects.FirstOrDefaultAsync(p => p.Name == "Test Project");
                if (testProject == null)
                {
                    testProject = new Project
                    {
                        Name = "Test Project",
                        Description = "A test project for task assignment",
                        StartDate = DateTime.UtcNow,
                        EndDate = DateTime.UtcNow.AddDays(30),
                        Status = ProjectStatus.InProgress,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.Projects.Add(testProject);
                    await _context.SaveChangesAsync();
                }

                // Create test tasks assigned to test user
                var existingTasks = await _context.Tasks.Where(t => t.AssignedToUserId == testUser.Id).CountAsync();
                if (existingTasks == 0)
                {
                    var testTasks = new[]
                    {
                        new Tasks
                        {
                            Title = "Complete User Dashboard",
                            Description = "Implement user dashboard functionality",
                            Status = TaskStatus.Todo,
                            Priority = TaskPriority.High,
                            DueDate = DateTime.UtcNow.AddDays(7),
                            ProjectId = testProject.Id,
                            AssignedToUserId = testUser.Id,
                            CreatedAt = DateTime.UtcNow
                        },
                        new Tasks
                        {
                            Title = "Fix Task Assignment",
                            Description = "Ensure tasks are properly assigned to users",
                            Status = TaskStatus.InProgress,
                            Priority = TaskPriority.Critical,
                            DueDate = DateTime.UtcNow.AddDays(3),
                            ProjectId = testProject.Id,
                            AssignedToUserId = testUser.Id,
                            CreatedAt = DateTime.UtcNow
                        },
                        new Tasks
                        {
                            Title = "Test Real-time Updates",
                            Description = "Verify that real-time updates work correctly",
                            Status = TaskStatus.Done,
                            Priority = TaskPriority.Medium,
                            DueDate = DateTime.UtcNow.AddDays(-1),
                            ProjectId = testProject.Id,
                            AssignedToUserId = testUser.Id,
                            CreatedAt = DateTime.UtcNow,
                            CompletedAt = DateTime.UtcNow.AddHours(-2)
                        }
                    };

                    _context.Tasks.AddRange(testTasks);
                    await _context.SaveChangesAsync();
                }

                return Ok(new
                {
                    Message = "Test data seeded successfully",
                    TestUser = new { testUser.Id, testUser.Email },
                    TestProject = new { testProject.Id, testProject.Name },
                    TasksCreated = 3
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Error = ex.Message });
            }
        }
    }
}
