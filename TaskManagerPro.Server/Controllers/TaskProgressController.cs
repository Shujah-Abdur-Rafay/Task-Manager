using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskManagerPro.Server.Data;
using TaskManagerPro.Server.Models;
using System.Security.Claims;
using TaskStatus = TaskManagerPro.Server.Models.TaskStatus;

namespace TaskManagerPro.Server.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TaskProgressController : ControllerBase
    {
        private readonly AppDbContext _context;

        public TaskProgressController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet("task/{taskId}")]
        public async Task<ActionResult<IEnumerable<object>>> GetTaskProgress(int taskId)
        {
            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;

            // Check if user has access to this task's progress
            var task = await _context.Tasks.FindAsync(taskId);
            if (task == null)
            {
                return NotFound("Task not found");
            }

            // Only admin or assigned user can view progress
            if (userRole != "Admin" && task.AssignedToUserId != currentUserId)
            {
                return Forbid("You can only view progress for tasks assigned to you");
            }

            var progressQuery = _context.TaskProgress
                .Include(tp => tp.User)
                .Where(tp => tp.TaskId == taskId);

            // If user is not admin, only show their own progress updates
            if (userRole != "Admin")
            {
                progressQuery = progressQuery.Where(tp => tp.UserId == currentUserId);
            }

            var progress = await progressQuery
                .OrderByDescending(tp => tp.CreatedAt)
                .Select(tp => new
                {
                    Id = tp.Id,
                    TaskId = tp.TaskId,
                    ProgressNote = tp.ProgressNote,
                    ProgressPercentage = tp.ProgressPercentage,
                    NewStatus = tp.NewStatus,
                    CreatedAt = tp.CreatedAt,
                    IsReadByAdmin = tp.IsReadByAdmin,
                    User = new
                    {
                        Id = tp.User.Id,
                        FirstName = tp.User.FirstName,
                        LastName = tp.User.LastName,
                        Email = tp.User.Email
                    }
                })
                .ToListAsync();

            return Ok(progress);
        }

        [HttpGet("unread")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<IEnumerable<object>>> GetUnreadProgress()
        {
            var unreadProgress = await _context.TaskProgress
                .Include(tp => tp.User)
                .Include(tp => tp.Task)
                .Where(tp => !tp.IsReadByAdmin)
                .OrderByDescending(tp => tp.CreatedAt)
                .Select(tp => new
                {
                    Id = tp.Id,
                    TaskId = tp.TaskId,
                    TaskTitle = tp.Task.Title,
                    ProgressNote = tp.ProgressNote,
                    ProgressPercentage = tp.ProgressPercentage,
                    NewStatus = tp.NewStatus,
                    CreatedAt = tp.CreatedAt,
                    User = new
                    {
                        Id = tp.User.Id,
                        FirstName = tp.User.FirstName,
                        LastName = tp.User.LastName,
                        Email = tp.User.Email
                    }
                })
                .ToListAsync();

            return Ok(unreadProgress);
        }

        [HttpPost]
        public async Task<ActionResult<object>> CreateTaskProgress(CreateTaskProgressRequest request)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            // Verify the task exists and user is assigned to it
            var task = await _context.Tasks.FindAsync(request.TaskId);
            if (task == null)
            {
                return NotFound("Task not found");
            }

            // Allow admin to add progress to any task, or user to add progress to their assigned tasks
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
            if (userRole != "Admin" && task.AssignedToUserId != userId)
            {
                return Forbid("You can only add progress to tasks assigned to you");
            }

            var taskProgress = new TaskProgress
            {
                TaskId = request.TaskId,
                UserId = userId,
                ProgressNote = request.ProgressNote,
                ProgressPercentage = request.ProgressPercentage,
                NewStatus = request.NewStatus,
                CreatedAt = DateTime.UtcNow,
                IsReadByAdmin = userRole == "Admin" // Auto-mark as read if admin creates it
            };

            _context.TaskProgress.Add(taskProgress);

            // Update task status if provided
            if (request.NewStatus.HasValue && request.NewStatus != task.Status)
            {
                task.Status = request.NewStatus.Value;
                if (request.NewStatus == TaskStatus.Done)
                {
                    task.CompletedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();

            // Update project progress after task progress is updated
            await UpdateProjectProgress(task.ProjectId);

            var result = await _context.TaskProgress
                .Include(tp => tp.User)
                .Where(tp => tp.Id == taskProgress.Id)
                .Select(tp => new
                {
                    Id = tp.Id,
                    TaskId = tp.TaskId,
                    ProgressNote = tp.ProgressNote,
                    ProgressPercentage = tp.ProgressPercentage,
                    NewStatus = tp.NewStatus,
                    CreatedAt = tp.CreatedAt,
                    IsReadByAdmin = tp.IsReadByAdmin,
                    User = new
                    {
                        Id = tp.User.Id,
                        FirstName = tp.User.FirstName,
                        LastName = tp.User.LastName,
                        Email = tp.User.Email
                    }
                })
                .FirstOrDefaultAsync();

            return CreatedAtAction(nameof(GetTaskProgress), new { taskId = request.TaskId }, result);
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

        [HttpPut("{id}/mark-read")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            var progress = await _context.TaskProgress.FindAsync(id);
            if (progress == null)
            {
                return NotFound();
            }

            progress.IsReadByAdmin = true;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpPut("mark-all-read")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> MarkAllAsRead()
        {
            await _context.TaskProgress
                .Where(tp => !tp.IsReadByAdmin)
                .ExecuteUpdateAsync(tp => tp.SetProperty(p => p.IsReadByAdmin, true));

            return NoContent();
        }
    }

    public class CreateTaskProgressRequest
    {
        public int TaskId { get; set; }
        public string ProgressNote { get; set; } = string.Empty;
        public int ProgressPercentage { get; set; } = 0;
        public TaskStatus? NewStatus { get; set; }
    }
}
