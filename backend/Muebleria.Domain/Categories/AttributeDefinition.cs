namespace Muebleria.Domain.Categories;

/// <summary>
/// Describes one category attribute. Its stable key will identify values in future product JSON documents
/// without turning this value object into an independently managed entity.
/// </summary>
public sealed class AttributeDefinition
{
    private AttributeDefinition()
    {
        Key = string.Empty;
        Name = string.Empty;
    }

    internal AttributeDefinition(string key, string name, AttributeDataType dataType, bool isFilterable)
    {
        Key = KebabCase.Normalize(key);
        SetDetails(name, dataType, isFilterable);
    }

    /// <summary>Gets the immutable logical key.</summary>
    public string Key { get; private set; }

    /// <summary>Gets the administrator-facing label.</summary>
    public string Name { get; private set; } = string.Empty;

    /// <summary>Gets the data type accepted by the attribute.</summary>
    public AttributeDataType DataType { get; private set; }

    /// <summary>Gets a value indicating whether this attribute can be used as a catalog filter.</summary>
    public bool IsFilterable { get; private set; }

    internal void Update(string name, AttributeDataType dataType, bool isFilterable)
    {
        SetDetails(name, dataType, isFilterable);
    }

    private void SetDetails(string name, AttributeDataType dataType, bool isFilterable)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        if (!Enum.IsDefined(dataType))
        {
            throw new ArgumentOutOfRangeException(nameof(dataType));
        }

        Name = name.Trim();
        DataType = dataType;
        IsFilterable = isFilterable;
    }
}
