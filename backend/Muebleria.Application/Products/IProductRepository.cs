using Muebleria.Domain.Products;
using Muebleria.Application.Catalog;

namespace Muebleria.Application.Products;

/// <summary>Provides persistence operations scoped to Product use cases.</summary>
public interface IProductRepository
{
    /// <summary>Loads an active product by public slug with its active photos, without tracking.</summary>
    Task<Product?> GetCatalogDetailBySlugAsync(string slug, CancellationToken cancellationToken);

    /// <summary>Lists active products filtered by category before materialization.</summary>
    Task<IReadOnlyList<Product>> ListByCategoryAsync(Guid categoryId, CancellationToken cancellationToken);

    /// <summary>Reads one bounded public catalog page with all filters applied in SQL.</summary>
    Task<CatalogProductSlice> ListCatalogPageAsync(CatalogProductQuery query, CancellationToken cancellationToken);

    /// <summary>Gets an active product by identifier.</summary>
    Task<Product?> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Loads an active aggregate and its active child photos for photo commands.</summary>
    Task<Product?> GetWithPhotosAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Finds a reserved Cloudinary ID globally, including soft-deleted rows.</summary>
    Task<ProductPhoto?> FindPhotoByPublicIdAsync(string publicId, CancellationToken cancellationToken);

    /// <summary>Serializes a Product's photo writes using its database row as the lock boundary.</summary>
    Task<TResult> ExecutePhotoMutationAsync<TResult>(
        Guid productId, Func<CancellationToken, Task<TResult>> operation, CancellationToken cancellationToken);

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
