using System.Text.Json;
using Muebleria.Domain.Products;

namespace Muebleria.Domain.Tests;

public sealed class ProductPhotoTests
{
    private static Product NewProduct()
    {
        using var json = JsonDocument.Parse("{}");
        return Product.Create(Guid.NewGuid(), "Mesa", "mesa-fotos", "", json.RootElement);
    }

    [Fact]
    public void Product_owns_photo_and_accepts_optional_part_label()
    {
        var product = NewProduct();
        var photo = product.AddPhoto("https://res.cloudinary.com/demo/image/upload/photo.jpg", "photo", null, 0);

        Assert.Equal(product.Id, photo.ProductId);
        Assert.Null(photo.PartLabel);
        Assert.Single(product.Photos);
        Assert.False(photo.IsDeleted);
    }

    [Fact]
    public void Photo_requires_https_and_nonnegative_sort_order()
    {
        var product = NewProduct();
        Assert.Throws<ArgumentException>(() => product.AddPhoto("http://example.test/photo.jpg", "photo", null, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            product.AddPhoto("https://example.test/photo.jpg", "photo", null, -1));
    }

    [Fact]
    public void Eighth_photo_is_allowed_ninth_is_rejected_and_deleted_photo_frees_capacity()
    {
        var product = NewProduct();
        var photos = Enumerable.Range(0, 8)
            .Select(index => product.AddPhoto("https://example.test/photo.jpg", $"photo-{index}", null, index))
            .ToArray();

        Assert.Throws<InvalidOperationException>(() =>
            product.AddPhoto("https://example.test/photo.jpg", "ninth", null, 8));
        var now = DateTimeOffset.UtcNow;
        Assert.True(product.SoftDeletePhoto(photos[0].Id, now));
        Assert.True(photos[0].IsDeleted);
        Assert.Equal(now, photos[0].DeletedAt);
        Assert.False(product.SoftDeletePhoto(photos[0].Id, now));
        Assert.NotNull(product.AddPhoto("https://example.test/photo.jpg", "replacement", "Pata", 0));
    }

    [Fact]
    public void Deleted_product_cannot_accept_new_photo()
    {
        var product = NewProduct();
        product.SoftDelete(DateTimeOffset.UtcNow);
        Assert.Throws<InvalidOperationException>(() =>
            product.AddPhoto("https://example.test/photo.jpg", "photo", null, 0));
    }
}
