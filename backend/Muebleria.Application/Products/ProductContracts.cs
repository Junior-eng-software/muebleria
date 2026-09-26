using System.Text.Json;
using Muebleria.Domain.Products;

namespace Muebleria.Application.Products;

/// <summary>Request to create a product with its complete attribute object.</summary>
public sealed record CreateProductRequest(
    Guid CategoryId,
    string Name,
    string Slug,
    string Description,
    JsonElement Attributes);

/// <summary>Request to replace editable product details and attributes.</summary>
public sealed record UpdateProductRequest(
    Guid CategoryId,
    string Name,
    string Slug,
    string Description,
    JsonElement Attributes);

/// <summary>Product returned by the administrative API.</summary>
public sealed record ProductDto(
    Guid Id,
    Guid CategoryId,
    string Name,
    string Slug,
    string Description,
    JsonElement Attributes)
{
    internal static ProductDto FromDomain(Product product) =>
        new(product.Id, product.CategoryId, product.Name, product.Slug, product.Description, product.Attributes.Clone());
}
