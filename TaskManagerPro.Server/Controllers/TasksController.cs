using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using TaskManagerPro.Server.Data;
using TaskManagerPro.Server.DTO;
using TaskManagerPro.Server.Models;
using TaskStatus = TaskManagerPro.Server.Models.TaskStatus;

namespace TaskManagerPro.Server.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class TasksController : ControllerBase
    {
        private readonly AppDbContext _context;

        public TasksController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<object>>> GetTasks()
        {
            var tasks = await _context.Tasks
                .Include(t => t.Project)
                .Include(t => t.AssignedToUser)
                .Include(t => t.ProgressUpdates)
                .Select(t => new
                {
                    Id = t.Id,
                    Title = t.Title,
                    Description = t.Description,
                    Status = t.Status,
                    Priority = t.Priority,
                    DueDate = t.DueDate,
                    CreatedAt = t.CreatedAt,
                    CompletedAt = t.CompletedAt,
                    ProjectId = t.ProjectId,
                    Project = t.Project != null ? new
                    {
                        Id = t.Project.Id,
                        Name = t.Project.Name
                    } : null,
                    AssignedToUserId = t.AssignedToUserId,
                    AssignedToUser = t.AssignedToUser != null ? new
                    {
                        Id = t.AssignedToUser.Id,
                        FirstName = t.AssignedToUser.FirstName,
                        LastName = t.AssignedToUser.LastName,
                        Email = t.AssignedToUser.Email
                    } : null,
                    IsCompleted = t.Status == TaskStatus.Done,
                    // Get the latest progress percentage
                    LatestProgressPercentage = t.ProgressUpdates
                        .OrderByDescending(p => p.CreatedAt)
                        .Select(p => (int?)p.ProgressPercentage)
                        .FirstOrDefault() ?? 0,
                    // Check if task is ready for admin approval (100% progress but not completed)
                    IsReadyForApproval = t.Status != TaskStatus.Done &&
                                       t.ProgressUpdates
                                           .OrderByDescending(p => p.CreatedAt)
                                           .Select(p => (int?)p.ProgressPercentage)
                                           .FirstOrDefault() >= 100
                })
                .ToListAsync();

            return Ok(tasks);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<TaskDto>> GetTask(int id)
        {
            var task = await _context.Tasks.FindAsync(id);
            if (task == null) return NotFound();

            return new TaskDto
            {
                Id = task.Id,
                Title = task.Title,
                Description = task.Description,
                IsCompleted = task.IsCompleted,
                DueDate = task.DueDate,
                ProjectId = task.ProjectId
            };
        }

        [HttpPost]
        public async Task<ActionResult<object>> CreateTask(CreateTaskRequest request)
        {
            // Validate project timeline
            var project = await _context.Projects.FindAsync(request.ProjectId);
            if (project == null)
            {
                return BadRequest("Project not found");
            }

            // Check if task due date is within project timeline
            if (request.DueDate.Date < project.StartDate.Date)
            {
                return BadRequest($"Task due date ({request.DueDate:yyyy-MM-dd}) cannot be before project start date ({project.StartDate:yyyy-MM-dd})");
            }

            if (request.DueDate.Date > project.EndDate.Date)
            {
                return BadRequest($"Task due date ({request.DueDate:yyyy-MM-dd}) cannot be after project end date ({project.EndDate:yyyy-MM-dd})");
            }

            var task = new Tasks
            {
                Title = request.Title,
                Description = request.Description,
                Status = TaskStatus.Todo,
                Priority = request.Priority,
                DueDate = request.DueDate,
                ProjectId = request.ProjectId,
                AssignedToUserId = request.AssignedToUserId,
                CreatedAt = DateTime.UtcNow
            };

            _context.Tasks.Add(task);
            await _context.SaveChangesAsync();

            // Return the created task with full details
            var createdTask = await _context.Tasks
                .Include(t => t.Project)
                .Include(t => t.AssignedToUser)
                .Where(t => t.Id == task.Id)
                .Select(t => new
                {
                    Id = t.Id,
                    Title = t.Title,
                    Description = t.Description,
                    Status = t.Status,
                    Priority = t.Priority,
                    DueDate = t.DueDate,
                    CreatedAt = t.CreatedAt,
                    CompletedAt = t.CompletedAt,
                    ProjectId = t.ProjectId,
                    Project = t.Project != null ? new
                    {
                        Id = t.Project.Id,
                        Name = t.Project.Name
                    } : null,
                    AssignedToUserId = t.AssignedToUserId,
                    AssignedToUser = t.AssignedToUser != null ? new
                    {
                        Id = t.AssignedToUser.Id,
                        FirstName = t.AssignedToUser.FirstName,
                        LastName = t.AssignedToUser.LastName,
                        Email = t.AssignedToUser.Email
                    } : null,
                    IsCompleted = t.Status == TaskStatus.Done
                })
                .FirstOrDefaultAsync();

            return CreatedAtAction(nameof(GetTask), new { id = task.Id }, createdTask);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateTask(int id, UpdateTaskRequest request)
        {
            var task = await _context.Tasks.FindAsync(id);
            if (task == null) return NotFound();

            // Validate project timeline if project or due date is being changed
            if (request.ProjectId != task.ProjectId || request.DueDate != task.DueDate)
            {
                var project = await _context.Projects.FindAsync(request.ProjectId);
                if (project == null)
                {
                    return BadRequest("Project not found");
                }

                // Check if task due date is within project timeline
                if (request.DueDate.Date < project.StartDate.Date)
                {
                    return BadRequest($"Task due date ({request.DueDate:yyyy-MM-dd}) cannot be before project start date ({project.StartDate:yyyy-MM-dd})");
                }

                if (request.DueDate.Date > project.EndDate.Date)
                {
                    return BadRequest($"Task due date ({request.DueDate:yyyy-MM-dd}) cannot be after project end date ({project.EndDate:yyyy-MM-dd})");
                }
            }

            task.Title = request.Title;
            task.Description = request.Description;
            task.Status = request.Status;
            task.Priority = request.Priority;
            task.DueDate = request.DueDate;
            task.ProjectId = request.ProjectId;
            task.AssignedToUserId = request.AssignedToUserId;

            await _context.SaveChangesAsync();

            // Update project progress after task status change
            await UpdateProjectProgress(task.ProjectId);

            return NoContent();
        }

        private async Task UpdateProjectProgress(int projectId)
        {
            // Get all tasks for the project with their latest progress
            var projectTasks = await _context.Tasks
                .Where(t => t.ProjectId == projectId)
                .Include(t => t.ProgressUpdates)
                .ToListAsync();

            if (!projectTasks.Any())
                return;

            double totalProgress = 0;
            int taskCount = projectTasks.Count;

            foreach (var task in projectTasks)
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

            // Update project status based on progress
            var project = await _context.Projects.FindAsync(projectId);
            if (project != null)
            {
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
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteTask(int id)
        {
            var task = await _context.Tasks.FindAsync(id);
            if (task == null) return NotFound();

            _context.Tasks.Remove(task);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpGet("statistics")]
        public async Task<ActionResult<object>> GetTaskStatistics()
        {
            var stats = await _context.Tasks
                .GroupBy(t => t.Status)
                .Select(g => new
                {
                    Status = g.Key,
                    Count = g.Count()
                })
                .ToListAsync();

            var priorityStats = await _context.Tasks
                .GroupBy(t => t.Priority)
                .Select(g => new
                {
                    Priority = g.Key,
                    Count = g.Count()
                })
                .ToListAsync();

            var totalTasks = await _context.Tasks.CountAsync();
            var completedTasks = await _context.Tasks.CountAsync(t => t.Status == TaskStatus.Done);
            var overdueTasks = await _context.Tasks.CountAsync(t => t.DueDate < DateTime.UtcNow && t.Status != TaskStatus.Done);

            return Ok(new
            {
                TotalTasks = totalTasks,
                CompletedTasks = completedTasks,
                OverdueTasks = overdueTasks,
                TasksByStatus = stats,
                TasksByPriority = priorityStats
            });
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateTaskStatus(int id, UpdateTaskStatusRequest request)
        {
            var task = await _context.Tasks.FindAsync(id);
            if (task == null)
                return NotFound();

            task.Status = request.Status;
            if (request.Status == TaskStatus.Done && task.CompletedAt == null)
            {
                task.CompletedAt = DateTime.UtcNow;
            }
            else if (request.Status != TaskStatus.Done)
            {
                task.CompletedAt = null;
            }

            await _context.SaveChangesAsync();

            // Update project progress after task status change
            await UpdateProjectProgress(task.ProjectId);

            return NoContent();
        }

        [HttpGet("validate-timeline")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<object>> ValidateTaskTimeline()
        {
            var invalidTasks = await _context.Tasks
                .Include(t => t.Project)
                .Where(t => t.DueDate.Date < t.Project.StartDate.Date || t.DueDate.Date > t.Project.EndDate.Date)
                .Select(t => new
                {
                    TaskId = t.Id,
                    TaskTitle = t.Title,
                    TaskDueDate = t.DueDate,
                    ProjectName = t.Project.Name,
                    ProjectStartDate = t.Project.StartDate,
                    ProjectEndDate = t.Project.EndDate,
                    Issue = t.DueDate.Date < t.Project.StartDate.Date ? "Before project start" : "After project end"
                })
                .ToListAsync();

            return Ok(new
            {
                InvalidTasksCount = invalidTasks.Count,
                InvalidTasks = invalidTasks
            });
        }

        [HttpPost("fix-timeline")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<object>> FixTaskTimeline()
        {
            var invalidTasks = await _context.Tasks
                .Include(t => t.Project)
                .Where(t => t.DueDate.Date < t.Project.StartDate.Date || t.DueDate.Date > t.Project.EndDate.Date)
                .ToListAsync();

            int fixedCount = 0;
            foreach (var task in invalidTasks)
            {
                // If task due date is before project start, set it to project start
                if (task.DueDate.Date < task.Project.StartDate.Date)
                {
                    task.DueDate = task.Project.StartDate;
                    fixedCount++;
                }
                // If task due date is after project end, set it to project end
                else if (task.DueDate.Date > task.Project.EndDate.Date)
                {
                    task.DueDate = task.Project.EndDate;
                    fixedCount++;
                }
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Message = $"Fixed {fixedCount} tasks to comply with project timeline",
                FixedTasksCount = fixedCount
            });
        }

        [HttpPatch("{id}/status")]
        public async Task<IActionResult> PatchTaskStatus(int id, UpdateTaskStatusRequest request)
        {
            var task = await _context.Tasks.FindAsync(id);
            if (task == null)
                return NotFound();

            task.Status = request.Status;
            if (request.Status == TaskStatus.Done && task.CompletedAt == null)
            {
                task.CompletedAt = DateTime.UtcNow;
            }
            else if (request.Status != TaskStatus.Done)
            {
                task.CompletedAt = null;
            }

            await _context.SaveChangesAsync();
            return NoContent();
        }


    }

    public class CreateTaskRequest
    {
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public TaskPriority Priority { get; set; } = TaskPriority.Medium;
        public DateTime DueDate { get; set; }
        public int ProjectId { get; set; }
        public int? AssignedToUserId { get; set; }
    }

    public class UpdateTaskRequest
    {
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public TaskStatus Status { get; set; }
        public TaskPriority Priority { get; set; }
        public DateTime DueDate { get; set; }
        public int ProjectId { get; set; }
        public int? AssignedToUserId { get; set; }
    }

    public class UpdateTaskStatusRequest
    {
        public TaskStatus Status { get; set; }
    }
}