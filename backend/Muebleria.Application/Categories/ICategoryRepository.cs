using Muebleria.Domain.Categories;

namespace Muebleria.Application.Categories;

/// <summary>
/// Provides persistence operations scoped to the Category aggregate.
/// </summary>
public interface ICategoryRepository
{
    /// <summary>Lists active categories.</summary>
    Task<IReadOnlyList<Category>> ListAsync(CancellationToken cancellationToken);

    /// <summary>Gets an active category by identifier.</summary>
    Task<Category?> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Gets an active category by its public slug.</summary>
    Task<Category?> GetBySlugAsync(string slug, CancellationToken cancellationToken);

    /// <summary>Checks slug uniqueness, including logically deleted rows reserved by the database constraint.</summary>
    Task<bool> SlugExistsAsync(Guid? excludedId, string slug, CancellationToken cancellationToken);

    /// <summary>Adds a new aggregate.</summary>
    Task AddAsync(Category category, CancellationToken cancellationToken);

    /// <summary>Commits tracked aggregate changes through the DbContext unit of work.</summary>
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
