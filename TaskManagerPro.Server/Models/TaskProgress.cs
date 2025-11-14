using System.ComponentModel.DataAnnotations;

namespace TaskManagerPro.Server.Models;

public class TaskProgress
{
    public int Id { get; set; }

    [Required]
    public int TaskId { get; set; }
    public virtual Tasks Task { get; set; } = null!;

    [Required]
    public int UserId { get; set; }
    public virtual User User { get; set; } = null!;

    [Required]
    [StringLength(1000)]
    public string ProgressNote { get; set; } = string.Empty;

    [Range(0, 100)]
    public int ProgressPercentage { get; set; } = 0;

    public TaskStatus? NewStatus { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public bool IsReadByAdmin { get; set; } = false;
}
