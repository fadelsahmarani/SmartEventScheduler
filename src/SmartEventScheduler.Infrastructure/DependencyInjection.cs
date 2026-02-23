using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Infrastructure.Jobs;
using SmartEventScheduler.Infrastructure.Persistence;
using SmartEventScheduler.Infrastructure.Services;

namespace SmartEventScheduler.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<SmartEventSchedulerDbContext>(options =>
        {
            options.UseNpgsql(
                configuration.GetConnectionString("DefaultConnection"),
                npgsqlOptions =>
                {
                    npgsqlOptions.MigrationsAssembly(typeof(SmartEventSchedulerDbContext).Assembly.FullName);
                });
        });

        services.AddScoped<ISmartEventSchedulerDbContext>(provider =>
            provider.GetRequiredService<SmartEventSchedulerDbContext>());

        // Auth services
        services.AddScoped<IJwtTokenService, JwtTokenService>();
        services.AddScoped<ICurrentUserService, CurrentUserService>();

        // Encryption
        services.AddSingleton<IEncryptionService, EncryptionService>();

        // AI services
        services.AddHttpClient();
        services.AddScoped<IGeminiService, GeminiService>();
        services.AddScoped<IChatToolExecutor, SchedulerChatToolExecutor>();

        // External calendar services
        services.AddScoped<IMicrosoftGraphService, MicrosoftGraphService>();
        services.AddScoped<IGoogleCalendarService, GoogleCalendarService>();
        services.AddScoped<ISyncService, SyncService>();
        services.AddScoped<ITokenRefreshService, GoogleTokenRefreshService>();

        // Background jobs
        services.AddScoped<SyncJob>();
        services.AddScoped<SyncWatchdogJob>();
        services.AddScoped<IBackgroundJobService, HangfireBackgroundJobService>();

        return services;
    }
}
