using System.Text.Json;
using Muebleria.Domain.Categories;
using Muebleria.Domain.Products;

namespace Muebleria.Application.Catalog;

/// <summary>A filter that visitors can use for a particular category.</summary>
public sealed record CatalogFilterDto(string Key, string Name, string DataType);

/// <summary>Only the category fields needed by the public catalog.</summary>
public sealed record CatalogCategoryDto(Guid Id, string Name, string Slug, IReadOnlyList<CatalogFilterDto> Filters)
{
    internal static CatalogCategoryDto FromDomain(Category category) =>
        new(category.Id, category.Name, category.Slug, category.AttributeDefinitions
            .Where(attribute => attribute.IsFilterable)
            .OrderBy(attribute => attribute.Key, StringComparer.Ordinal)
            .Select(attribute => new CatalogFilterDto(attribute.Key, attribute.Name, attribute.DataType.ToString()))
            .ToArray());
}

/// <summary>Only fields already supported by the public product-list contract.</summary>
public sealed record CatalogProductDto(
    Guid Id, Guid CategoryId, string Name, string Slug, string Description, JsonElement Attributes)
{
    internal static CatalogProductDto FromDomain(Product product) =>
        new(product.Id, product.CategoryId, product.Name, product.Slug,
            product.Description, product.Attributes.Clone());
}

/// <summary>A persisted delivery image with only the fields needed by the public gallery.</summary>
public sealed record CatalogProductPhotoDto(Guid Id, string Url, string? PartLabel, int SortOrder);

/// <summary>Public product detail, kept separate from the lightweight list contract.</summary>
public sealed record CatalogProductDetailDto(
    Guid Id, Guid CategoryId, string Name, string Slug, string Description, JsonElement Attributes,
    IReadOnlyList<CatalogProductPhotoDto> Photos)
{
    internal static CatalogProductDetailDto FromDomain(Product product) =>
        new(product.Id, product.CategoryId, product.Name, product.Slug,
            product.Description, product.Attributes.Clone(), product.Photos
                .Where(photo => !photo.IsDeleted)
                .OrderBy(photo => photo.SortOrder).ThenBy(photo => photo.Id)
                .Select(photo => new CatalogProductPhotoDto(photo.Id, photo.SecureUrl, photo.PartLabel, photo.SortOrder))
                .ToArray());
}

/// <summary>A public page without a global count or offset.</summary>
public sealed record CatalogProductPageDto(IReadOnlyList<CatalogProductDto> Items, string? NextCursor);

/// <summary>One raw query-string filter, before category-schema validation.</summary>
public sealed record CatalogRawFilter(string Key, string Value);

/// <summary>The untrusted public product-list request.</summary>
public sealed record CatalogProductsRequest(
    string? Category, string? Limit, string? Cursor, IReadOnlyList<CatalogRawFilter> Filters);

/// <summary>One validated, correctly typed JSONB equality filter.</summary>
public sealed record CatalogFilter(string Key, JsonElement Value);

/// <summary>Validated query intent passed to persistence.</summary>
public sealed record CatalogProductQuery(
    Guid CategoryId, int Limit, IReadOnlyList<CatalogFilter> Filters,
    string? AfterName, Guid? AfterId);

/// <summary>The bounded database result, including whether another page exists.</summary>
public sealed record CatalogProductSlice(IReadOnlyList<Product> Items, bool HasMore);
