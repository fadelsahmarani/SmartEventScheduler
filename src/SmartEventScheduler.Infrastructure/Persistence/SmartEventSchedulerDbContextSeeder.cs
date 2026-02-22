using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SmartEventScheduler.Domain.Entities;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Infrastructure.Persistence;

public static class SmartEventSchedulerDbContextSeeder
{
    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<SmartEventSchedulerDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<SmartEventSchedulerDbContext>>();

        try
        {
            await context.Database.MigrateAsync();

            await SeedRolesAsync(context);
            await SeedAdminUserAsync(context);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "An error occurred while seeding the database");
            throw;
        }
    }

    private static async Task SeedRolesAsync(SmartEventSchedulerDbContext context)
    {
        if (await context.Roles.AnyAsync()) return;

        var roles = new[]
        {
            new Role { Name = "Admin" },
            new Role { Name = "User" }
        };

        context.Roles.AddRange(roles);
        await context.SaveChangesAsync();
    }

    private static async Task SeedAdminUserAsync(SmartEventSchedulerDbContext context)
    {
        if (await context.Users.AnyAsync(u => u.Email == "admin@smarteventscheduler.com")) return;

        var adminRole = await context.Roles.FirstAsync(r => r.Name == "Admin");

        var admin = new User
        {
            Username = "admin",
            Email = "admin@smarteventscheduler.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"),
            FullName = "System Administrator",
            AuthProvider = AuthProvider.Local,
            IsActive = true
        };

        admin.UserRoles.Add(new UserRole { User = admin, Role = adminRole });

        context.Users.Add(admin);
        await context.SaveChangesAsync();
    }
}
