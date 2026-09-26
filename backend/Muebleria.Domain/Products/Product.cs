using System.Text.Json;
using Muebleria.Domain.Categories;

namespace Muebleria.Domain.Products;

/// <summary>A furniture product whose category defines its variable attributes.</summary>
public sealed class Product
{
    private Product()
    {
        Name = string.Empty;
        Slug = string.Empty;
        Description = string.Empty;
    }

    private Product(Guid id, Guid categoryId, string name, string slug, string description, JsonElement attributes)
    {
        Id = id;
        SetDetails(categoryId, name, slug, description, attributes);
    }

    /// <summary>Gets the product identifier.</summary>
    public Guid Id { get; private set; }

    /// <summary>Gets the owning category identifier.</summary>
    public Guid CategoryId { get; private set; }

    /// <summary>Gets the display name.</summary>
    public string Name { get; private set; } = string.Empty;

    /// <summary>Gets the globally unique URL slug.</summary>
    public string Slug { get; private set; } = string.Empty;

    /// <summary>Gets the plain-text description.</summary>
    public string Description { get; private set; } = string.Empty;

    /// <summary>Gets the flat JSON attribute object.</summary>
    public JsonElement Attributes { get; private set; }

    /// <summary>Gets a value indicating whether this product is logically deleted.</summary>
    public bool IsDeleted { get; private set; }

    /// <summary>Gets the first logical deletion instant.</summary>
    public DateTimeOffset? DeletedAt { get; private set; }

    /// <summary>Creates a product after the application validates its category schema.</summary>
    public static Product Create(Guid categoryId, string name, string slug, string description, JsonElement attributes)
    {
        return new Product(Guid.NewGuid(), categoryId, name, slug, description, attributes);
    }

    /// <summary>Replaces all editable fields, including the complete attribute object.</summary>
    public void Update(Guid categoryId, string name, string slug, string description, JsonElement attributes)
    {
        if (IsDeleted)
        {
            throw new InvalidOperationException("A deleted product cannot be modified.");
        }

        SetDetails(categoryId, name, slug, description, attributes);
    }

    /// <summary>Logically deletes the product once.</summary>
    public void SoftDelete(DateTimeOffset deletedAt)
    {
        if (IsDeleted)
        {
            return;
        }

        IsDeleted = true;
        DeletedAt = deletedAt;
    }

    private void SetDetails(Guid categoryId, string name, string slug, string description, JsonElement attributes)
    {
        if (categoryId == Guid.Empty)
        {
            throw new ArgumentException("CategoryId is required.", nameof(categoryId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        ArgumentNullException.ThrowIfNull(description);
        EnsureAttributeShape(attributes);

        CategoryId = categoryId;
        Name = name.Trim();
        Slug = KebabCase.Normalize(slug);
        Description = description;
        Attributes = attributes.Clone();
    }

    private static void EnsureAttributeShape(JsonElement attributes)
    {
        if (attributes.ValueKind != JsonValueKind.Object)
        {
            throw new ArgumentException("Attributes must be a JSON object.", nameof(attributes));
        }

        var keys = new HashSet<string>(StringComparer.Ordinal);
        foreach (var property in attributes.EnumerateObject())
        {
            if (!keys.Add(property.Name) || property.Value.ValueKind is not
                (JsonValueKind.String or JsonValueKind.Number or JsonValueKind.True or JsonValueKind.False))
            {
                throw new ArgumentException("Attributes must have unique keys and primitive values.", nameof(attributes));
            }
        }
    }
}
