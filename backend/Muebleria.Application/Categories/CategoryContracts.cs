using Muebleria.Domain.Categories;

namespace Muebleria.Application.Categories;

/// <summary>Request to create a category.</summary>
public sealed record CreateCategoryRequest(string Name, string? Slug);

/// <summary>Request to update category details. A null slug preserves the existing slug.</summary>
public sealed record UpdateCategoryRequest(string Name, string? Slug);

/// <summary>Request to add an attribute definition.</summary>
public sealed record CreateAttributeDefinitionRequest(
    string Key,
    string Name,
    string DataType,
    bool IsFilterable);

/// <summary>Request to update an attribute definition while preserving its route key.</summary>
public sealed record UpdateAttributeDefinitionRequest(
    string Name,
    string DataType,
    bool IsFilterable);

/// <summary>An attribute definition returned by the administrative API.</summary>
public sealed record AttributeDefinitionDto(
    string Key,
    string Name,
    string DataType,
    bool IsFilterable)
{
    internal static AttributeDefinitionDto FromDomain(AttributeDefinition attribute)
    {
        return new AttributeDefinitionDto(
            attribute.Key,
            attribute.Name,
            attribute.DataType.ToString(),
            attribute.IsFilterable);
    }
}

/// <summary>A category returned by the administrative API.</summary>
public sealed record CategoryDto(
    Guid Id,
    string Name,
    string Slug,
    IReadOnlyCollection<AttributeDefinitionDto> Attributes)
{
    internal static CategoryDto FromDomain(Category category)
    {
        return new CategoryDto(
            category.Id,
            category.Name,
            category.Slug,
            category.AttributeDefinitions
                .Select(AttributeDefinitionDto.FromDomain)
                .OrderBy(attribute => attribute.Key, StringComparer.Ordinal)
                .ToArray());
    }
}
