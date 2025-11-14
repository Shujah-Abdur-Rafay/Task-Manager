using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TaskManagerPro.Server.Migrations
{
    /// <inheritdoc />
    public partial class FixUserRoles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Fix user roles: Admin = 0, User = 1
            // Update old Admin (2) to new Admin (0)
            migrationBuilder.Sql("UPDATE Users SET Role = 0 WHERE Role = 2");
            // Update old User (0) to new User (1)
            migrationBuilder.Sql("UPDATE Users SET Role = 1 WHERE Role = 0 AND Email != 'admin@taskmanager.com'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Revert user roles back to old values
            migrationBuilder.Sql("UPDATE Users SET Role = 2 WHERE Role = 0");
            migrationBuilder.Sql("UPDATE Users SET Role = 0 WHERE Role = 1");
        }
    }
}
