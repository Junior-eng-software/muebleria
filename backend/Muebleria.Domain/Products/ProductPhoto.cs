namespace Muebleria.Domain.Products;

/// <summary>A persisted image belonging to a Product aggregate.</summary>
public sealed class ProductPhoto
{
    private ProductPhoto()
    {
        SecureUrl = string.Empty;
        PublicId = string.Empty;
    }

    private ProductPhoto(Guid productId, string secureUrl, string publicId, string? partLabel, int sortOrder)
    {
        Id = Guid.NewGuid();
        ProductId = productId;
        SecureUrl = secureUrl;
        PublicId = publicId;
        PartLabel = partLabel;
        SortOrder = sortOrder;
    }

    /// <summary>Gets the image identifier.</summary>
    public Guid Id { get; private set; }
    /// <summary>Gets the owning product identifier.</summary>
    public Guid ProductId { get; private set; }
    /// <summary>Gets the verified HTTPS delivery URL.</summary>
    public string SecureUrl { get; private set; }
    /// <summary>Gets the globally unique Cloudinary public ID.</summary>
    public string PublicId { get; private set; }
    /// <summary>Gets an optional furniture-part label.</summary>
    public string? PartLabel { get; private set; }
    /// <summary>Gets the display order.</summary>
    public int SortOrder { get; private set; }
    /// <summary>Gets whether the image is logically deleted.</summary>
    public bool IsDeleted { get; private set; }
    /// <summary>Gets the logical deletion instant.</summary>
    public DateTimeOffset? DeletedAt { get; private set; }

    internal static ProductPhoto Create(Guid productId, string secureUrl, string publicId, string? partLabel, int sortOrder)
    {
        if (productId == Guid.Empty)
        {
            throw new ArgumentException("ProductId is required.", nameof(productId));
        }

        if (!Uri.TryCreate(secureUrl, UriKind.Absolute, out var uri) ||
            uri.Scheme != Uri.UriSchemeHttps || string.IsNullOrWhiteSpace(uri.Host))
        {
            throw new ArgumentException("SecureUrl must be an HTTPS URL.", nameof(secureUrl));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(publicId);
        if (sortOrder < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(sortOrder));
        }

        return new ProductPhoto(productId, secureUrl, publicId, string.IsNullOrWhiteSpace(partLabel) ? null : partLabel.Trim(), sortOrder);
    }

    /// <summary>Logically deletes this image without destroying its remote asset.</summary>
    public void SoftDelete(DateTimeOffset deletedAt)
    {
        if (IsDeleted)
        {
            return;
        }

        IsDeleted = true;
        DeletedAt = deletedAt;
    }
}
