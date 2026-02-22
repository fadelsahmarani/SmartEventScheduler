using System.Net;
using System.Text.Json;
using FluentValidation;

namespace SmartEventScheduler.WebApi.Middleware;

public class GlobalExceptionHandler
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(RequestDelegate next, ILogger<GlobalExceptionHandler> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        _logger.LogError(exception, "An unhandled exception occurred");

        var (statusCode, message) = exception switch
        {
            ValidationException validationEx => (
                (int)HttpStatusCode.BadRequest,
                new
                {
                    error = "Validation failed",
                    details = validationEx.Errors.Select(e => new { e.PropertyName, e.ErrorMessage })
                } as object),
            KeyNotFoundException => (
                (int)HttpStatusCode.NotFound,
                new { error = exception.Message } as object),
            UnauthorizedAccessException => (
                (int)HttpStatusCode.Unauthorized,
                new { error = "Unauthorized" } as object),
            _ => (
                (int)HttpStatusCode.InternalServerError,
                new { error = "An unexpected error occurred" } as object)
        };

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = statusCode;

        var json = JsonSerializer.Serialize(message, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        });

        await context.Response.WriteAsync(json);
    }
}
