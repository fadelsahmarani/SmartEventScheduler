using Hangfire.Dashboard;

namespace SmartEventScheduler.WebApi.Filters;

public class HangfireDevAuthFilter : IDashboardAuthorizationFilter
{
    public bool Authorize(DashboardContext context) => true;
}
