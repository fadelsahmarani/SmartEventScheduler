using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SmartEventScheduler.Domain.Entities;

namespace SmartEventScheduler.Infrastructure.Persistence.Configurations;

public class UserConnectionConfiguration : IEntityTypeConfiguration<UserConnection>
{
    public void Configure(EntityTypeBuilder<UserConnection> builder)
    {
        builder.HasKey(c => c.Id);

        builder.HasIndex(c => new { c.UserId, c.Provider }).IsUnique();

        builder.Property(c => c.AccessToken).IsRequired().HasColumnType("text");
        builder.Property(c => c.RefreshToken).HasColumnType("text");

        builder.HasOne(c => c.User)
            .WithMany(u => u.Connections)
            .HasForeignKey(c => c.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
