namespace SmartEventScheduler.Application.Features.Users.DTOs;

public class UserSearchDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = default!;
    public string Email { get; set; } = default!;
}
