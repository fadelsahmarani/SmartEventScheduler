using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Auth.DTOs;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Entities;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Auth.Commands;

public record RegisterCommand(string Username, string Email, string Password, string FullName) : IRequest<Result<AuthResponse>>;

public class RegisterCommandValidator : AbstractValidator<RegisterCommand>
{
    public RegisterCommandValidator()
    {
        RuleFor(x => x.Username).NotEmpty().MinimumLength(3).MaximumLength(100);
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Password).NotEmpty().MinimumLength(6);
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(200);
    }
}

public class RegisterCommandHandler : IRequestHandler<RegisterCommand, Result<AuthResponse>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly IJwtTokenService _jwtService;

    public RegisterCommandHandler(ISmartEventSchedulerDbContext context, IJwtTokenService jwtService)
    {
        _context = context;
        _jwtService = jwtService;
    }

    public async Task<Result<AuthResponse>> Handle(RegisterCommand request, CancellationToken cancellationToken)
    {
        if (await _context.Users.AnyAsync(u => u.Email == request.Email, cancellationToken))
            return Result<AuthResponse>.Failure("Email already registered");

        if (await _context.Users.AnyAsync(u => u.Username == request.Username, cancellationToken))
            return Result<AuthResponse>.Failure("Username already taken");

        var userRole = await _context.Roles.FirstOrDefaultAsync(r => r.Name == "User", cancellationToken);
        if (userRole == null)
            return Result<AuthResponse>.Failure("System error: User role not found", 500);

        var user = new User
        {
            Username = request.Username,
            Email = request.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            FullName = request.FullName,
            AuthProvider = AuthProvider.Local
        };

        user.UserRoles.Add(new UserRole { User = user, Role = userRole });

        _context.Users.Add(user);
        await _context.SaveChangesAsync(cancellationToken);

        var roles = new List<string> { "User" };
        var token = _jwtService.GenerateToken(user, roles);

        return Result<AuthResponse>.Success(new AuthResponse
        {
            Token = token,
            Email = user.Email,
            FullName = user.FullName,
            Roles = roles
        });
    }
}
