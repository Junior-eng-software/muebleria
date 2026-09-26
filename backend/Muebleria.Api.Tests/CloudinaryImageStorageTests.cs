using CloudinaryDotNet;
using Microsoft.Extensions.Options;
using Muebleria.Application.Products;
using Muebleria.Infrastructure.Images;

namespace Muebleria.Api.Tests;

public sealed class CloudinaryImageStorageTests
{
    [Fact]
    public void Missing_credentials_fail_without_exposing_secret()
    {
        var storage = new CloudinaryImageStorage(Options.Create(new CloudinaryOptions()), TimeProvider.System);
        Assert.Throws<ImageStorageUnavailableException>(() =>
            storage.CreateUploadAuthorization(Guid.NewGuid()));
    }

    [Fact]
    public void Invalid_cloud_name_fails_before_creating_a_client_url()
    {
        var storage = new CloudinaryImageStorage(Options.Create(new CloudinaryOptions
        {
            CloudName = "invalid/cloud",
            ApiKey = "public-key",
            ApiSecret = "private-secret",
        }), TimeProvider.System);
        Assert.Throws<ImageStorageUnavailableException>(() =>
            storage.CreateUploadAuthorization(Guid.NewGuid()));
    }

    [Fact]
    public void Signature_uses_official_sdk_and_never_returns_secret()
    {
        var settings = new CloudinaryOptions
        {
            CloudName = "demo",
            ApiKey = "public-key",
            ApiSecret = "private-secret",
        };
        var storage = new CloudinaryImageStorage(Options.Create(settings), TimeProvider.System);
        var productId = Guid.NewGuid();
        var authorization = storage.CreateUploadAuthorization(productId);
        Assert.StartsWith($"muebleria/products/{productId:N}/", authorization.PublicId);
        Assert.Equal("false", authorization.Overwrite);
        var sdk = new Cloudinary(new Account(settings.CloudName, settings.ApiKey, settings.ApiSecret));
        Assert.Equal(sdk.Api.SignParameters(new Dictionary<string, object>
        {
            ["timestamp"] = authorization.Timestamp,
            ["public_id"] = authorization.PublicId,
            ["overwrite"] = "false",
        }), authorization.Signature);
        Assert.DoesNotContain(settings.ApiSecret, System.Text.Json.JsonSerializer.Serialize(authorization));
    }

    [Fact]
    public async Task Invalid_result_signature_or_product_prefix_is_rejected_before_remote_lookup()
    {
        var storage = new CloudinaryImageStorage(Options.Create(new CloudinaryOptions
        {
            CloudName = "demo",
            ApiKey = "public-key",
            ApiSecret = "private-secret",
        }), TimeProvider.System);
        var authorization = storage.CreateUploadAuthorization(Guid.NewGuid());
        await Assert.ThrowsAsync<ImageStorageInvalidAssetException>(() =>
            storage.VerifyUploadAsync(Guid.NewGuid(), authorization.PublicId,
                "https://res.cloudinary.com/demo/image/upload/photo.jpg", 1, "invalid", default));
    }
}
