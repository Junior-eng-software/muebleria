using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Muebleria.Application.Catalog;
using Muebleria.Application.Products;
using Muebleria.Domain.Products;
using Npgsql;

namespace Muebleria.Infrastructure.Persistence;

/// <summary>Persists Product aggregates using the shared DbContext.</summary>
public sealed class ProductRepository(MuebleriaDbContext dbContext) : IProductRepository
{
    /// <inheritdoc />
    public Task<Product?> GetCatalogDetailBySlugAsync(string slug, CancellationToken cancellationToken) =>
        dbContext.Products.AsNoTracking().Include(product => product.Photos)
            .SingleOrDefaultAsync(product => product.Slug == slug, cancellationToken);

    /// <inheritdoc />
    public async Task<IReadOnlyList<Product>> ListByCategoryAsync(Guid categoryId, CancellationToken cancellationToken) =>
        await dbContext.Products.AsNoTracking()
            .Where(product => product.CategoryId == categoryId)
            .OrderBy(product => product.Name).ToListAsync(cancellationToken);

    /// <inheritdoc />
    public async Task<CatalogProductSlice> ListCatalogPageAsync(
        CatalogProductQuery query, CancellationToken cancellationToken)
    {
        var specification = new ProductCatalogSpecification.Builder(query.CategoryId)
            .WithFilters(query.Filters)
            .After(query.AfterName, query.AfterId)
            .WithLimit(query.Limit)
            .Build();
        var rows = await specification.Apply(dbContext.Products.AsNoTracking())
            .ToListAsync(cancellationToken);
        return new CatalogProductSlice(rows.Take(query.Limit).ToArray(), rows.Count > query.Limit);
    }

    /// <inheritdoc />
    public Task<Product?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        dbContext.Products.SingleOrDefaultAsync(product => product.Id == id, cancellationToken);

    /// <inheritdoc />
    public Task<Product?> GetWithPhotosAsync(Guid id, CancellationToken cancellationToken) =>
        dbContext.Products.Include(product => product.Photos)
            .SingleOrDefaultAsync(product => product.Id == id, cancellationToken);

    /// <inheritdoc />
    public Task<ProductPhoto?> FindPhotoByPublicIdAsync(string publicId, CancellationToken cancellationToken) =>
        dbContext.ProductPhotos.IgnoreQueryFilters().AsNoTracking()
            .SingleOrDefaultAsync(photo => photo.PublicId == publicId, cancellationToken);

    /// <inheritdoc />
    public async Task<TResult> ExecutePhotoMutationAsync<TResult>(
        Guid productId, Func<CancellationToken, Task<TResult>> operation, CancellationToken cancellationToken)
    {
        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);
        await using var command = dbContext.Database.GetDbConnection().CreateCommand();
        command.Transaction = transaction.GetDbTransaction();
        command.CommandText = "SELECT 1 FROM \"Products\" WHERE \"Id\" = @id FOR UPDATE";
        var parameter = command.CreateParameter();
        parameter.ParameterName = "id";
        parameter.Value = productId;
        command.Parameters.Add(parameter);
        await command.ExecuteScalarAsync(cancellationToken);
        // Discard any aggregate loaded for preflight checks so capacity is read again under the lock.
        dbContext.ChangeTracker.Clear();
        var result = await operation(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return result;
    }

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
