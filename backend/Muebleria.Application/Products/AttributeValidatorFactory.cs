using System.Text.Json;
using Muebleria.Domain.Categories;

namespace Muebleria.Application.Products;

/// <summary>Resolves the sole value validator for each supported category attribute type.</summary>
public static class AttributeValidatorFactory
{
    /// <summary>Returns a JSON primitive validator or fails for unsupported data types.</summary>
    public static Func<JsonElement, bool> Create(AttributeDataType dataType) => dataType switch
    {
        AttributeDataType.Text => value => value.ValueKind == JsonValueKind.String,
        AttributeDataType.Number => value => value.ValueKind == JsonValueKind.Number,
        AttributeDataType.Boolean => value => value.ValueKind is JsonValueKind.True or JsonValueKind.False,
        _ => throw new NotSupportedException($"Attribute type '{dataType}' is not supported."),
    };
}
