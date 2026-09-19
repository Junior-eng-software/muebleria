namespace Muebleria.Domain.Categories;

/// <summary>
/// Represents the aggregate root that owns a furniture category and its attribute schema.
/// </summary>
public sealed class Category
{
    private readonly List<AttributeDefinition> attributeDefinitions = [];

    private Category()
    {
        Name = string.Empty;
        Slug = string.Empty;
    }

    private Category(Guid id, string name, string slug)
    {
        Id = id;
        Name = NormalizeName(name);
        Slug = KebabCase.Normalize(slug);
    }

    /// <summary>Gets the category identifier.</summary>
    public Guid Id { get; private set; }

    /// <summary>Gets the display name.</summary>
    public string Name { get; private set; }

    /// <summary>Gets the stable URL slug.</summary>
    public string Slug { get; private set; }

    /// <summary>Gets the attribute definitions owned by this category.</summary>
    public IReadOnlyCollection<AttributeDefinition> AttributeDefinitions => attributeDefinitions;

    /// <summary>Gets a value indicating whether the category has been logically deleted.</summary>
    public bool IsDeleted { get; private set; }

    /// <summary>Gets the time at which the category was logically deleted.</summary>
    public DateTimeOffset? DeletedAt { get; private set; }

    /// <summary>Creates a category, deriving its slug from the name when no slug is supplied.</summary>
    public static Category Create(string name, string? slug = null)
    {
        var normalizedName = NormalizeName(name);
        return new Category(Guid.NewGuid(), normalizedName, string.IsNullOrWhiteSpace(slug) ? normalizedName : slug);
    }

    /// <summary>Updates administrator-editable category details.</summary>
    public void Update(string name, string? slug = null)
    {
        EnsureMutable();
        Name = NormalizeName(name);
        if (slug is not null)
        {
            Slug = KebabCase.Normalize(slug);
        }
    }

    /// <summary>Adds an owned attribute definition.</summary>
    public AttributeDefinition AddAttribute(
        string key,
        string name,
        AttributeDataType dataType,
        bool isFilterable)
    {
        EnsureMutable();
        var normalizedKey = KebabCase.Normalize(key);
        if (attributeDefinitions.Any(attribute =>
            string.Equals(attribute.Key, normalizedKey, StringComparison.Ordinal)))
        {
            throw new DuplicateAttributeKeyException(normalizedKey);
        }

        var attribute = new AttributeDefinition(normalizedKey, name, dataType, isFilterable);
        attributeDefinitions.Add(attribute);
        return attribute;
    }

    /// <summary>Updates an owned attribute without changing its stable key.</summary>
    public bool UpdateAttribute(string key, string name, AttributeDataType dataType, bool isFilterable)
    {
        EnsureMutable();
        var normalizedKey = KebabCase.Normalize(key);
        var attribute = attributeDefinitions.SingleOrDefault(candidate =>
            string.Equals(candidate.Key, normalizedKey, StringComparison.Ordinal));
        if (attribute is null)
        {
            return false;
        }

        attribute.Update(name, dataType, isFilterable);
        return true;
    }

    /// <summary>Removes an owned attribute definition.</summary>
    public bool RemoveAttribute(string key)
    {
        EnsureMutable();
        var normalizedKey = KebabCase.Normalize(key);
        var attribute = attributeDefinitions.SingleOrDefault(candidate =>
            string.Equals(candidate.Key, normalizedKey, StringComparison.Ordinal));
        return attribute is not null && attributeDefinitions.Remove(attribute);
    }

    /// <summary>Logically deletes the category. Repeated calls leave the first deletion time unchanged.</summary>
    public void SoftDelete(DateTimeOffset deletedAt)
    {
        if (IsDeleted)
        {
            return;
        }

        IsDeleted = true;
        DeletedAt = deletedAt;
    }

    private static string NormalizeName(string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        return name.Trim();
    }

    private void EnsureMutable()
    {
        if (IsDeleted)
        {
            throw new InvalidOperationException("A deleted category cannot be modified.");
        }
    }
}
