using Microsoft.EntityFrameworkCore;
using Muebleria.Application.Categories;
using Muebleria.Domain.Categories;
using Npgsql;

namespace Muebleria.Infrastructure.Persistence;

/// <summary>
/// Persists Category aggregates through the shared EF Core unit of work.
/// </summary>
public sealed class CategoryRepository(MuebleriaDbContext dbContext) : ICategoryRepository
{
    /// <inheritdoc />
    public async Task<IReadOnlyList<Category>> ListAsync(CancellationToken cancellationToken)
    {
        return await dbContext.Categories
            .AsNoTracking()
            .OrderBy(category => category.Name)
            .ToListAsync(cancellationToken);
    }

    /// <inheritdoc />
    public Task<Category?> GetByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        return dbContext.Categories.SingleOrDefaultAsync(
            category => category.Id == id,
            cancellationToken);
    }

    /// <inheritdoc />
    public Task<Category?> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
        dbContext.Categories.AsNoTracking()
            .SingleOrDefaultAsync(category => category.Slug == slug, cancellationToken);

    /// <inheritdoc />
    public Task<bool> SlugExistsAsync(
        Guid? excludedId,
        string slug,
        CancellationToken cancellationToken)
    {
        return dbContext.Categories
            .IgnoreQueryFilters()
            .AnyAsync(
                category => category.Slug == slug &&
                    (!excludedId.HasValue || category.Id != excludedId.Value),
                cancellationToken);
    }

    /// <inheritdoc />
    public async Task AddAsync(Category category, CancellationToken cancellationToken)
    {
        await dbContext.Categories.AddAsync(category, cancellationToken);
    }

    /// <inheritdoc />
    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
            })
        {
            throw new CategoryConflictException("The category change conflicts with an existing value.");
        }
    }
}
