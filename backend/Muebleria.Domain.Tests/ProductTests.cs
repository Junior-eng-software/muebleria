using System.Text.Json;
using Muebleria.Domain.Products;

namespace Muebleria.Domain.Tests;

/// <summary>Verifies Product aggregate invariants without persistence.</summary>
public sealed class ProductTests
{
    /// <summary>Creation and update preserve typed primitive attributes and normalize the slug.</summary>
    [Fact]
    public void Create_and_update_preserve_fields()
    {
        var categoryId = Guid.NewGuid();
        var product = Product.Create(categoryId, " Mesa ", "Mesa Sala", "Plain text", Json("{" +
            "\"material\":\"wood\",\"weight\":12.5,\"featured\":true}"));

        Assert.NotEqual(Guid.Empty, product.Id);
        Assert.Equal(categoryId, product.CategoryId);
        Assert.Equal("Mesa", product.Name);
        Assert.Equal("mesa-sala", product.Slug);
        Assert.Equal(JsonValueKind.Number, product.Attributes.GetProperty("weight").ValueKind);

        product.Update(Guid.NewGuid(), "Silla", "silla", "Another", Json("{}"));
        Assert.Equal("silla", product.Slug);
        Assert.Empty(product.Attributes.EnumerateObject());
    }

    /// <summary>Soft deletion is idempotent and blocks later edits.</summary>
    [Fact]
    public void Soft_delete_is_idempotent_and_blocks_updates()
    {
        var product = Product.Create(Guid.NewGuid(), "Mesa", "mesa", "", Json("{}"));
        var first = new DateTimeOffset(2026, 9, 26, 0, 0, 0, TimeSpan.Zero);
        product.SoftDelete(first);
        product.SoftDelete(first.AddHours(1));

        Assert.Equal(first, product.DeletedAt);
        Assert.Throws<InvalidOperationException>(() =>
            product.Update(Guid.NewGuid(), "Silla", "silla", "", Json("{}")));
    }

    /// <summary>Domain rejects arrays, nested objects, null, and duplicate keys.</summary>
    [Theory]
    [InlineData("[]")]
    [InlineData("{\"material\":null}")]
    [InlineData("{\"material\":[]}")]
    [InlineData("{\"material\":{}}")]
    [InlineData("{\"material\":1,\"material\":2}")]
    public void Invalid_attribute_shape_is_rejected(string json)
    {
        Assert.Throws<ArgumentException>(() =>
            Product.Create(Guid.NewGuid(), "Mesa", "mesa", "", Json(json)));
    }

    private static JsonElement Json(string json) => JsonDocument.Parse(json).RootElement.Clone();
}
