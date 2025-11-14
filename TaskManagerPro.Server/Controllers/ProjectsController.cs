using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskManagerPro.Server.Data;
using TaskManagerPro.Server.DTO;
using TaskManagerPro.Server.Models;
using Microsoft.AspNetCore.Authorization;
using TaskStatus = TaskManagerPro.Server.Models.TaskStatus;

namespace TaskManagerPro.Server.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class ProjectsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ProjectsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<object>>> GetProjects()
        {
            var projects = await _context.Projects
                .Include(p => p.Tasks)
                    .ThenInclude(t => t.ProgressUpdates)
                .ToListAsync();

            var projectsWithProgress = projects.Select(p => new
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                StartDate = p.StartDate,
                EndDate = p.EndDate,
                Status = p.Status,
                CreatedAt = p.CreatedAt,
                TasksCount = p.Tasks.Count,
                CompletedTasks = p.Tasks.Count(t => t.Status == TaskStatus.Done),
                Progress = CalculateProjectProgress(p.Tasks)
            }).ToList();

            return Ok(projectsWithProgress);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<object>> GetProject(int id)
        {
            var project = await _context.Projects
                .Include(p => p.Tasks)
                    .ThenInclude(t => t.AssignedToUser)
                .Include(p => p.Tasks)
                    .ThenInclude(t => t.ProgressUpdates)
                .Where(p => p.Id == id)
                .FirstOrDefaultAsync();

            if (project == null)
                return NotFound();

            var result = new
            {
                Id = project.Id,
                Name = project.Name,
                Description = project.Description,
                StartDate = project.StartDate,
                EndDate = project.EndDate,
                Status = project.Status,
                CreatedAt = project.CreatedAt,
                Tasks = project.Tasks.Select(t => new
                {
                    Id = t.Id,
                    Title = t.Title,
                    Description = t.Description,
                    Status = t.Status,
                    Priority = t.Priority,
                    DueDate = t.DueDate,
                    CreatedAt = t.CreatedAt,
                    CompletedAt = t.CompletedAt,
                    AssignedToUser = t.AssignedToUser != null ? new
                    {
                        Id = t.AssignedToUser.Id,
                        FirstName = t.AssignedToUser.FirstName,
                        LastName = t.AssignedToUser.LastName,
                        Email = t.AssignedToUser.Email
                    } : null
                }).ToList(),
                TasksCount = project.Tasks.Count,
                CompletedTasks = project.Tasks.Count(t => t.Status == TaskStatus.Done),
                Progress = CalculateProjectProgress(project.Tasks)
            };

            return Ok(result);
        }

        private double CalculateProjectProgress(ICollection<Tasks> tasks)
        {
            if (!tasks.Any())
                return 0;

            double totalProgress = 0;
            int taskCount = tasks.Count;

            foreach (var task in tasks)
            {
                // If task is marked as Done, it's 100% complete regardless of progress updates
                if (task.Status == TaskStatus.Done)
                {
                    totalProgress += 100;
                }
                else
                {
                    // Get the latest progress percentage for this task
                    var latestProgress = task.ProgressUpdates
                        .OrderByDescending(p => p.CreatedAt)
                        .FirstOrDefault();

                    if (latestProgress != null)
                    {
                        totalProgress += latestProgress.ProgressPercentage;
                    }
                    // Tasks without progress updates and not completed count as 0%
                }
            }

            // Calculate average progress
            return Math.Round(totalProgress / taskCount, 1);
        }

        [HttpPost]
        public async Task<ActionResult<object>> CreateProject(CreateProjectRequest request)
        {
            var project = new Project
            {
                Name = request.Name,
                Description = request.Description,
                StartDate = request.StartDate,
                EndDate = request.EndDate,
                Status = ProjectStatus.Planning,
                CreatedAt = DateTime.UtcNow
            };

            _context.Projects.Add(project);
            await _context.SaveChangesAsync();

            // Return the created project with full details
            var createdProject = await _context.Projects
                .Where(p => p.Id == project.Id)
                .Select(p => new
                {
                    Id = p.Id,
                    Name = p.Name,
                    Description = p.Description,
                    StartDate = p.StartDate,
                    EndDate = p.EndDate,
                    Status = p.Status,
                    CreatedAt = p.CreatedAt,
                    TasksCount = 0,
                    CompletedTasks = 0,
                    Progress = 0.0
                })
                .FirstOrDefaultAsync();

            return CreatedAtAction(nameof(GetProject), new { id = project.Id }, createdProject);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateProject(int id, UpdateProjectRequest request)
        {
            var project = await _context.Projects.FindAsync(id);
            if (project == null)
                return NotFound();

            project.Name = request.Name;
            project.Description = request.Description;
            project.StartDate = request.StartDate;
            project.EndDate = request.EndDate;
            project.Status = request.Status;

            await _context.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteProject(int id)
        {
            var project = await _context.Projects
                .Include(p => p.Tasks)
                    .ThenInclude(t => t.ProgressUpdates)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (project == null)
                return NotFound();

            // Log what will be deleted for transparency
            var taskCount = project.Tasks.Count;
            var progressCount = project.Tasks.SelectMany(t => t.ProgressUpdates).Count();

            // Delete the project - cascade delete will handle all related data
            // This will automatically delete:
            // 1. All tasks in the project
            // 2. All progress updates for those tasks
            // 3. The project itself
            _context.Projects.Remove(project);
            await _context.SaveChangesAsync();

            return Ok(new {
                message = $"Project '{project.Name}' deleted successfully along with {taskCount} tasks and {progressCount} progress updates.",
                deletedTasksCount = taskCount,
                deletedProgressCount = progressCount
            });
        }



        [HttpPost("{id}/refresh-status")]
        public async Task<IActionResult> RefreshProjectStatus(int id)
        {
            var project = await _context.Projects
                .Include(p => p.Tasks)
                    .ThenInclude(t => t.ProgressUpdates)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (project == null)
                return NotFound();

            await UpdateProjectStatus(project);
            return Ok();
        }

        [HttpPost("refresh-all-status")]
        public async Task<IActionResult> RefreshAllProjectStatus()
        {
            var projects = await _context.Projects
                .Include(p => p.Tasks)
                    .ThenInclude(t => t.ProgressUpdates)
                .ToListAsync();

            int updatedCount = 0;
            foreach (var project in projects)
            {
                var oldStatus = project.Status;
                await UpdateProjectStatus(project);
                if (project.Status != oldStatus)
                {
                    updatedCount++;
                }
            }

            return Ok(new {
                Message = $"Refreshed status for {projects.Count} projects",
                UpdatedCount = updatedCount,
                Projects = projects.Select(p => new {
                    Id = p.Id,
                    Name = p.Name,
                    Status = p.Status,
                    TasksCount = p.Tasks.Count,
                    CompletedTasks = p.Tasks.Count(t => t.Status == TaskStatus.Done)
                })
            });
        }

        private async Task UpdateProjectStatus(Project project)
        {
            if (!project.Tasks.Any())
                return;

            double totalProgress = 0;
            int taskCount = project.Tasks.Count;

            foreach (var task in project.Tasks)
            {
                // If task is marked as Done, it's 100% complete regardless of progress updates
                if (task.Status == TaskStatus.Done)
                {
                    totalProgress += 100;
                }
                else
                {
                    // Get the latest progress percentage for this task
                    var latestProgress = task.ProgressUpdates
                        .OrderByDescending(p => p.CreatedAt)
                        .FirstOrDefault();

                    if (latestProgress != null)
                    {
                        totalProgress += latestProgress.ProgressPercentage;
                    }
                    // Tasks without progress updates and not completed count as 0%
                }
            }

            // Calculate average progress
            double projectProgress = totalProgress / taskCount;

            // Auto-update project status based on progress
            if (projectProgress >= 100)
            {
                project.Status = ProjectStatus.Completed;
            }
            else if (projectProgress > 0)
            {
                // Only change to InProgress if not manually set to OnHold or Cancelled
                if (project.Status == ProjectStatus.Planning)
                {
                    project.Status = ProjectStatus.InProgress;
                }
                // If project was manually set to Completed but progress is not 100%, revert to InProgress
                else if (project.Status == ProjectStatus.Completed && projectProgress < 100)
                {
                    project.Status = ProjectStatus.InProgress;
                }
            }

            await _context.SaveChangesAsync();
        }

        [HttpGet("statistics")]
        public async Task<ActionResult<object>> GetProjectStatistics()
        {
            var stats = await _context.Projects
                .GroupBy(p => p.Status)
                .Select(g => new
                {
                    Status = g.Key,
                    Count = g.Count()
                })
                .ToListAsync();

            var totalProjects = await _context.Projects.CountAsync();
            var activeProjects = await _context.Projects.CountAsync(p => p.Status == ProjectStatus.InProgress);
            var completedProjects = await _context.Projects.CountAsync(p => p.Status == ProjectStatus.Completed);

            return Ok(new
            {
                TotalProjects = totalProjects,
                ActiveProjects = activeProjects,
                CompletedProjects = completedProjects,
                ProjectsByStatus = stats
            });
        }
    }

    public class CreateProjectRequest
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
    }

    public class UpdateProjectRequest
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public ProjectStatus Status { get; set; }
    }
}
