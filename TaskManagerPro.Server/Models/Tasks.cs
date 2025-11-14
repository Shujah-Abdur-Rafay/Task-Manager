using System.ComponentModel.DataAnnotations;

namespace TaskManagerPro.Server.Models;

public class Tasks
{
    public int Id { get; set; }

    [Required]
    [StringLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [StringLength(1000)]
    public string Description { get; set; } = string.Empty;

    public TaskStatus Status { get; set; } = TaskStatus.Todo;
    public TaskPriority Priority { get; set; } = TaskPriority.Medium;
    public DateTime DueDate { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }

    public int ProjectId { get; set; }
    public virtual Project Project { get; set; } = null!;

    public int? AssignedToUserId { get; set; }
    public virtual User? AssignedToUser { get; set; }

    // Navigation properties
    public virtual ICollection<TaskProgress> ProgressUpdates { get; set; } = new List<TaskProgress>();

    // Computed property for backward compatibility
    public bool IsCompleted => Status == TaskStatus.Done;
}

public enum TaskStatus
{
    Todo = 0,
    InProgress = 1,
    InReview = 2,
    Done = 3,
    Cancelled = 4
}

public enum TaskPriority
{
    Low = 0,
    Medium = 1,
    High = 2,
    Critical = 3
}
