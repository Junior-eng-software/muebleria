using Microsoft.EntityFrameworkCore;
using Muebleria.Application.Products;
using Muebleria.Domain.Products;
using Npgsql;

namespace Muebleria.Infrastructure.Persistence;

/// <summary>Persists Product aggregates using the shared DbContext.</summary>
public sealed class ProductRepository(MuebleriaDbContext dbContext) : IProductRepository
{
    /// <inheritdoc />
    public async Task<IReadOnlyList<Product>> ListAsync(CancellationToken cancellationToken) =>
        await dbContext.Products.AsNoTracking().OrderBy(product => product.Name).ToListAsync(cancellationToken);

    /// <inheritdoc />
    public Task<Product?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        dbContext.Products.SingleOrDefaultAsync(product => product.Id == id, cancellationToken);

    /// <inheritdoc />
    public Task<bool> SlugExistsAsync(Guid? excludedId, string slug, CancellationToken cancellationToken) =>
        dbContext.Products.IgnoreQueryFilters().AnyAsync(product =>
            product.Slug == slug && (!excludedId.HasValue || product.Id != excludedId.Value), cancellationToken);

    /// <inheritdoc />
    public Task<bool> ActiveUsesAttributeKeyAsync(Guid categoryId, string key, CancellationToken cancellationToken) =>
        dbContext.Products.AnyAsync(product => product.CategoryId == categoryId &&
            EF.Functions.JsonExists(product.Attributes, key), cancellationToken);

    /// <inheritdoc />
    public Task<bool> ActiveExistsByCategoryAsync(Guid categoryId, CancellationToken cancellationToken) =>
        dbContext.Products.AnyAsync(product => product.CategoryId == categoryId, cancellationToken);

    /// <inheritdoc />
    public async Task AddAsync(Product product, CancellationToken cancellationToken) =>
        await dbContext.Products.AddAsync(product, cancellationToken);

    /// <inheritdoc />
    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
        { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            throw new ProductConflictException("The product change conflicts with an existing value.");
        }
    }
}
