using Muebleria.Domain.Categories;

namespace Muebleria.Domain.Tests;

/// <summary>Verifies Category aggregate invariants.</summary>
public sealed class CategoryTests
{
    /// <summary>Creation trims names and normalizes slugs.</summary>
    [Fact]
    public void Create_builds_valid_category_and_normalizes_slug()
    {
        var category = Category.Create("  Muebles de Sala  ", "Muebles de Sala");

        Assert.NotEqual(Guid.Empty, category.Id);
        Assert.Equal("Muebles de Sala", category.Name);
        Assert.Equal("muebles-de-sala", category.Slug);
        Assert.False(category.IsDeleted);
        Assert.Empty(category.AttributeDefinitions);
    }

    /// <summary>Blank display names are rejected.</summary>
    [Fact]
    public void Create_rejects_blank_name()
    {
        Assert.Throws<ArgumentException>(() => Category.Create("   "));
    }

    /// <summary>Attribute keys are normalized and new definitions are owned by the category.</summary>
    [Fact]
    public void AddAttribute_normalizes_key_and_adds_definition()
    {
        var category = Category.Create("Sofás");

        var attribute = category.AddAttribute("Material Principal", "Material", AttributeDataType.Text, true);

        Assert.Equal("material-principal", attribute.Key);
        Assert.Single(category.AttributeDefinitions);
    }

    /// <summary>Logical attribute keys are unique inside their category.</summary>
    [Fact]
    public void AddAttribute_rejects_duplicate_normalized_key()
    {
        var category = Category.Create("Sofás");
        category.AddAttribute("material-principal", "Material", AttributeDataType.Text, true);

        Assert.Throws<DuplicateAttributeKeyException>(() =>
            category.AddAttribute("Material Principal", "Otro", AttributeDataType.Text, false));
    }

    /// <summary>Updating visible metadata cannot change the stable attribute key.</summary>
    [Fact]
    public void UpdateAttribute_preserves_key()
    {
        var category = Category.Create("Sofás");
        category.AddAttribute("material", "Material", AttributeDataType.Text, true);

        var updated = category.UpdateAttribute("material", "Peso", AttributeDataType.Number, false);

        Assert.True(updated);
        var attribute = Assert.Single(category.AttributeDefinitions);
        Assert.Equal("material", attribute.Key);
        Assert.Equal("Peso", attribute.Name);
        Assert.Equal(AttributeDataType.Number, attribute.DataType);
        Assert.False(attribute.IsFilterable);
    }

    /// <summary>Attributes are removed through the aggregate root.</summary>
    [Fact]
    public void RemoveAttribute_removes_owned_value()
    {
        var category = Category.Create("Sofás");
        category.AddAttribute("material", "Material", AttributeDataType.Text, true);

        Assert.True(category.RemoveAttribute("material"));
        Assert.Empty(category.AttributeDefinitions);
    }

    /// <summary>Soft deletion records the supplied instant and is idempotent.</summary>
    [Fact]
    public void SoftDelete_sets_state_and_preserves_first_timestamp()
    {
        var category = Category.Create("Sofás");
        var first = new DateTimeOffset(2026, 9, 19, 5, 0, 0, TimeSpan.Zero);

        category.SoftDelete(first);
        category.SoftDelete(first.AddHours(1));

        Assert.True(category.IsDeleted);
        Assert.Equal(first, category.DeletedAt);
    }

    /// <summary>Deleted aggregates reject ordinary mutations.</summary>
    [Fact]
    public void Deleted_category_rejects_mutations()
    {
        var category = Category.Create("Sofás");
        category.SoftDelete(DateTimeOffset.UtcNow);

        Assert.Throws<InvalidOperationException>(() => category.Update("Sala"));
        Assert.Throws<InvalidOperationException>(() =>
            category.AddAttribute("material", "Material", AttributeDataType.Text, true));
        Assert.Throws<InvalidOperationException>(() => category.RemoveAttribute("material"));
    }
}
