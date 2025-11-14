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
    public class DashboardController : ControllerBase
    {
        private readonly AppDbContext _context;

        public DashboardController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet("admin-stats")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<object>> GetAdminStats()
        {
            var totalProjects = await _context.Projects.CountAsync();
            var totalTasks = await _context.Tasks.CountAsync();
            var totalUsers = await _context.Users.CountAsync();
            var activeUsers = await _context.Users.CountAsync(u => u.IsActive);

            // Enhanced task status counts
            var todoTasks = await _context.Tasks.CountAsync(t => t.Status == TaskStatus.Todo);
            var inProgressTasks = await _context.Tasks.CountAsync(t => t.Status == TaskStatus.InProgress);
            var inReviewTasks = await _context.Tasks.CountAsync(t => t.Status == TaskStatus.InReview);
            var completedTasks = await _context.Tasks.CountAsync(t => t.Status == TaskStatus.Done);
            var cancelledTasks = await _context.Tasks.CountAsync(t => t.Status == TaskStatus.Cancelled);
            var pendingTasks = todoTasks + inProgressTasks + inReviewTasks; // All non-completed, non-cancelled
            var overdueTasks = await _context.Tasks.CountAsync(t => t.DueDate < DateTime.UtcNow && t.Status != TaskStatus.Done);

            // Tasks by status
            var tasksByStatus = await _context.Tasks
                .GroupBy(t => t.Status)
                .Select(g => new
                {
                    Status = g.Key.ToString(),
                    Count = g.Count()
                })
                .ToListAsync();

            // Tasks by priority
            var tasksByPriority = await _context.Tasks
                .GroupBy(t => t.Priority)
                .Select(g => new
                {
                    Priority = g.Key.ToString(),
                    Count = g.Count()
                })
                .ToListAsync();

            // Projects by status
            var projectsByStatus = await _context.Projects
                .GroupBy(p => p.Status)
                .Select(g => new
                {
                    Status = g.Key.ToString(),
                    Count = g.Count()
                })
                .ToListAsync();

            // Enhanced tasks per user with detailed status breakdown
            var tasksPerUser = await _context.Tasks
                .Include(t => t.AssignedToUser)
                .Where(t => t.AssignedToUser != null)
                .GroupBy(t => new { t.AssignedToUser!.Id, t.AssignedToUser.FirstName, t.AssignedToUser.LastName })
                .Select(g => new
                {
                    UserId = g.Key.Id,
                    UserName = $"{g.Key.FirstName} {g.Key.LastName}",
                    TotalTasks = g.Count(),
                    TodoTasks = g.Count(t => t.Status == TaskStatus.Todo),
                    InProgressTasks = g.Count(t => t.Status == TaskStatus.InProgress),
                    InReviewTasks = g.Count(t => t.Status == TaskStatus.InReview),
                    CompletedTasks = g.Count(t => t.Status == TaskStatus.Done),
                    CancelledTasks = g.Count(t => t.Status == TaskStatus.Cancelled),
                    PendingTasks = g.Count(t => t.Status != TaskStatus.Done && t.Status != TaskStatus.Cancelled),
                    OverdueTasks = g.Count(t => t.DueDate < DateTime.UtcNow && t.Status != TaskStatus.Done)
                })
                .ToListAsync();

            return Ok(new
            {
                TotalProjects = totalProjects,
                TotalTasks = totalTasks,
                TotalUsers = totalUsers,
                ActiveUsers = activeUsers,
                TodoTasks = todoTasks,
                InProgressTasks = inProgressTasks,
                InReviewTasks = inReviewTasks,
                CompletedTasks = completedTasks,
                CancelledTasks = cancelledTasks,
                PendingTasks = pendingTasks,
                OverdueTasks = overdueTasks,
                TasksByStatus = tasksByStatus,
                TasksByPriority = tasksByPriority,
                ProjectsByStatus = projectsByStatus,
                TasksPerUser = tasksPerUser
            });
        }

        [HttpGet("user-stats")]
        [Authorize]
        public async Task<ActionResult<object>> GetUserStats()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var totalTasks = await _context.Tasks.CountAsync(t => t.AssignedToUserId == userId);

            // Enhanced status breakdown for user
            var todoTasks = await _context.Tasks.CountAsync(t => t.AssignedToUserId == userId && t.Status == TaskStatus.Todo);
            var inProgressTasks = await _context.Tasks.CountAsync(t => t.AssignedToUserId == userId && t.Status == TaskStatus.InProgress);
            var inReviewTasks = await _context.Tasks.CountAsync(t => t.AssignedToUserId == userId && t.Status == TaskStatus.InReview);
            var completedTasks = await _context.Tasks.CountAsync(t => t.AssignedToUserId == userId && t.Status == TaskStatus.Done);
            var cancelledTasks = await _context.Tasks.CountAsync(t => t.AssignedToUserId == userId && t.Status == TaskStatus.Cancelled);
            var pendingTasks = todoTasks + inProgressTasks + inReviewTasks; // All non-completed, non-cancelled
            var overdueTasks = await _context.Tasks.CountAsync(t => t.AssignedToUserId == userId && t.DueDate < DateTime.UtcNow && t.Status != TaskStatus.Done);

            // User's tasks by status
            var tasksByStatus = await _context.Tasks
                .Where(t => t.AssignedToUserId == userId)
                .GroupBy(t => t.Status)
                .Select(g => new
                {
                    Status = g.Key.ToString(),
                    Count = g.Count()
                })
                .ToListAsync();

            // User's tasks by priority
            var tasksByPriority = await _context.Tasks
                .Where(t => t.AssignedToUserId == userId)
                .GroupBy(t => t.Priority)
                .Select(g => new
                {
                    Priority = g.Key.ToString(),
                    Count = g.Count()
                })
                .ToListAsync();

            // Recent tasks for user (last 5)
            var recentTasks = await _context.Tasks
                .Include(t => t.Project)
                .Where(t => t.AssignedToUserId == userId)
                .OrderByDescending(t => t.CreatedAt)
                .Take(5)
                .Select(t => new
                {
                    Id = t.Id,
                    Title = t.Title,
                    Status = t.Status.ToString(),
                    Priority = t.Priority.ToString(),
                    DueDate = t.DueDate,
                    ProjectName = t.Project.Name
                })
                .ToListAsync();

            return Ok(new
            {
                TotalTasks = totalTasks,
                TodoTasks = todoTasks,
                InProgressTasks = inProgressTasks,
                InReviewTasks = inReviewTasks,
                CompletedTasks = completedTasks,
                CancelledTasks = cancelledTasks,
                PendingTasks = pendingTasks,
                OverdueTasks = overdueTasks,
                TasksByStatus = tasksByStatus,
                TasksByPriority = tasksByPriority,
                RecentTasks = recentTasks
            });
        }
    }
}
