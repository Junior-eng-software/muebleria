using Muebleria.Domain.Products;

namespace Muebleria.Application.Products;

/// <summary>Provides persistence operations scoped to Product use cases.</summary>
public interface IProductRepository
{
    /// <summary>Lists active products.</summary>
    Task<IReadOnlyList<Product>> ListAsync(CancellationToken cancellationToken);

    /// <summary>Gets an active product by identifier.</summary>
    Task<Product?> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Checks global slug uniqueness including deleted rows.</summary>
    Task<bool> SlugExistsAsync(Guid? excludedId, string slug, CancellationToken cancellationToken);

    /// <summary>Checks whether any active product in a category contains a key.</summary>
    Task<bool> ActiveUsesAttributeKeyAsync(Guid categoryId, string key, CancellationToken cancellationToken);

    /// <summary>Checks whether a category still has any active products.</summary>
    Task<bool> ActiveExistsByCategoryAsync(Guid categoryId, CancellationToken cancellationToken);

    /// <summary>Adds a product aggregate.</summary>
    Task AddAsync(Product product, CancellationToken cancellationToken);

    /// <summary>Commits tracked changes through the DbContext.</summary>
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
