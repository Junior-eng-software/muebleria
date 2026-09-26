using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Muebleria.Domain.Categories;
using Muebleria.Domain.Products;
using Muebleria.Infrastructure.Authentication;
using Muebleria.Infrastructure.Identity;

namespace Muebleria.Infrastructure.Persistence;

/// <summary>
/// Represents the Entity Framework Core unit of work for Mueblería persistence.
/// </summary>
/// <param name="options">The options used to configure the context.</param>
public sealed class MuebleriaDbContext(DbContextOptions<MuebleriaDbContext> options)
    : IdentityDbContext<ApplicationUser, IdentityRole, string>(options)
{
    /// <summary>
    /// Gets the persisted opaque refresh tokens.
    /// </summary>
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    /// <summary>
    /// Gets the category aggregate roots.
    /// </summary>
    public DbSet<Category> Categories => Set<Category>();

    /// <summary>Gets the product aggregate roots.</summary>
    public DbSet<Product> Products => Set<Product>();

    /// <summary>Gets child images; Product remains their aggregate root.</summary>
    public DbSet<ProductPhoto> ProductPhotos => Set<ProductPhoto>();

    /// <summary>
    /// Configures model mappings supplied by future persistence features.
    /// </summary>
    /// <param name="modelBuilder">The builder used to configure the model.</param>
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.ToTable("RefreshTokens");
            entity.HasKey(token => token.Id);
            entity.Property(token => token.UserId).IsRequired();
            entity.Property(token => token.TokenHash).HasMaxLength(64).IsRequired();
            entity.Property(token => token.ExpiresAtUtc).IsRequired();
            entity.HasIndex(token => token.TokenHash).IsUnique();
            entity.HasOne<ApplicationUser>()
                .WithMany()
                .HasForeignKey(token => token.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Category>(entity =>
        {
            entity.ToTable("Categories");
            entity.HasKey(category => category.Id);
            entity.Property(category => category.Id).ValueGeneratedNever();
            entity.Property(category => category.Name).HasMaxLength(200).IsRequired();
            entity.Property(category => category.Slug).HasMaxLength(200).IsRequired();
            entity.Property(category => category.IsDeleted).IsRequired();
            entity.Property(category => category.DeletedAt);
            entity.HasIndex(category => category.Slug).IsUnique();
            entity.HasQueryFilter(category => !category.IsDeleted);

            entity.OwnsMany(category => category.AttributeDefinitions, attributes =>
            {
                attributes.ToTable("AttributeDefinitions");
                attributes.WithOwner().HasForeignKey("CategoryId");
                attributes.Property<Guid>("CategoryId");
                attributes.Property(attribute => attribute.Key)
                    .HasMaxLength(100)
                    .ValueGeneratedNever()
                    .IsRequired();
                attributes.Property(attribute => attribute.Name).HasMaxLength(200).IsRequired();
                attributes.Property(attribute => attribute.DataType)
                    .HasConversion<string>()
                    .HasMaxLength(20)
                    .IsRequired();
                attributes.Property(attribute => attribute.IsFilterable).IsRequired();
                attributes.HasKey("CategoryId", nameof(AttributeDefinition.Key));
            });

            entity.Navigation(category => category.AttributeDefinitions)
                .UsePropertyAccessMode(PropertyAccessMode.Field);
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.ToTable("Products");
            entity.HasKey(product => product.Id);
            entity.Property(product => product.Id).ValueGeneratedNever();
            entity.Property(product => product.Name).HasMaxLength(200).IsRequired();
            entity.Property(product => product.Slug).HasMaxLength(200).IsRequired();
            entity.Property(product => product.Description).IsRequired();
            entity.Property(product => product.Attributes).HasColumnType("jsonb").IsRequired();
            entity.Property(product => product.IsDeleted).IsRequired();
            entity.Property(product => product.DeletedAt);
            entity.HasIndex(product => product.Slug).IsUnique();
            entity.HasIndex(product => product.CategoryId);
            entity.HasIndex(product => product.Attributes).HasMethod("gin");
            entity.HasQueryFilter(product => !product.IsDeleted);
            entity.HasOne<Category>().WithMany().HasForeignKey(product => product.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasMany(product => product.Photos).WithOne()
                .HasForeignKey(photo => photo.ProductId).OnDelete(DeleteBehavior.Restrict);
            entity.Navigation(product => product.Photos).UsePropertyAccessMode(PropertyAccessMode.Field);
        });

        modelBuilder.Entity<ProductPhoto>(entity =>
        {
            entity.ToTable("ProductPhotos");
            entity.HasKey(photo => photo.Id);
            entity.Property(photo => photo.Id).ValueGeneratedNever();
            entity.Property(photo => photo.PublicId).HasMaxLength(300).IsRequired();
            entity.Property(photo => photo.SecureUrl).HasMaxLength(2048).IsRequired();
            entity.Property(photo => photo.PartLabel).HasMaxLength(100);
            entity.Property(photo => photo.SortOrder).IsRequired();
            entity.Property(photo => photo.IsDeleted).IsRequired();
            entity.Property(photo => photo.DeletedAt);
            entity.HasIndex(photo => photo.PublicId).IsUnique();
            entity.HasIndex(photo => new { photo.ProductId, photo.SortOrder, photo.Id });
            entity.HasQueryFilter(photo => !photo.IsDeleted);
        });
    }
}
