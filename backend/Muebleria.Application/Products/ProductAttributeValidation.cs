using System.Text.Json;
using FluentValidation;
using FluentValidation.Results;
using Muebleria.Application.Categories;

namespace Muebleria.Application.Products;

/// <summary>Checks a complete product JSON object against its active category schema.</summary>
public sealed class ProductAttributeValidation(ICategoryRepository categories)
{
    /// <summary>Checks every supplied key and value against an active category.</summary>
    public async Task ValidateAsync(Guid categoryId, JsonElement attributes, CancellationToken cancellationToken)
    {
        var category = await categories.GetByIdAsync(categoryId, cancellationToken)
            ?? throw new ProductResourceNotFoundException($"Category '{categoryId}' was not found.");
        var definitions = category.AttributeDefinitions.ToDictionary(definition => definition.Key, StringComparer.Ordinal);
        var failures = new List<ValidationFailure>();

        foreach (var property in attributes.EnumerateObject())
        {
            if (!definitions.TryGetValue(property.Name, out var definition))
            {
                failures.Add(new ValidationFailure($"Attributes.{property.Name}", "Attribute key is not defined by the category."));
                continue;
            }

            if (!AttributeValidatorFactory.Create(definition.DataType)(property.Value))
            {
                failures.Add(new ValidationFailure(
                    $"Attributes.{property.Name}",
                    $"Attribute value must be {definition.DataType}."));
            }
        }

        if (failures.Count > 0)
        {
            throw new ValidationException(failures);
        }
    }
}
