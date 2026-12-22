using System.ComponentModel.DataAnnotations;

namespace AdModelShop.Api.Options;

public sealed class LoginLockoutOptions
{
    public const string SectionName = "LoginLockout";

    [Range(1, 20)]
    public int MaxFailedAttempts { get; set; } = 3;

    [Range(1, 1440)]
    public int LockoutMinutes { get; set; } = 15;

    public TimeSpan LockoutDuration => TimeSpan.FromMinutes(LockoutMinutes);
}
