namespace Muebleria.Application.Catalog;

/// <summary>Read-only public catalog use cases.</summary>
public interface ICatalogService
{
    /// <summary>Resolves active public product detail by canonical slug.</summary>
    Task<CatalogProductDetailDto> GetProductDetailAsync(string slug, CancellationToken cancellationToken);

    /// <summary>Lists active categories and only their public filters.</summary>
    Task<IReadOnlyList<CatalogCategoryDto>> ListCategoriesAsync(CancellationToken cancellationToken);

    /// <summary>Validates a category-scoped query before reading products.</summary>
    Task<CatalogProductPageDto> ListProductsAsync(
        CatalogProductsRequest request, CancellationToken cancellationToken);
}
