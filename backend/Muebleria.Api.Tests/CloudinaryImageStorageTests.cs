using System.Text.Json;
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
    public void Signature_uses_canonical_parameter_order_and_preserves_contract()
    {
        var settings = new CloudinaryOptions
        {
            CloudName = "demo",
            ApiKey = "public-key",
            ApiSecret = "private-secret",
        };
        var now = DateTimeOffset.FromUnixTimeSeconds(1_790_460_000);
        var storage = new CloudinaryImageStorage(Options.Create(settings), new FixedTimeProvider(now));
        var productId = Guid.NewGuid();
        var authorization = storage.CreateUploadAuthorization(productId);
        Assert.StartsWith($"muebleria/products/{productId:N}/", authorization.PublicId);
        Assert.True(Guid.TryParseExact(authorization.PublicId.Split('/')[^1], "N", out _));
        Assert.Equal(now.ToUnixTimeSeconds(), authorization.Timestamp);
        Assert.Equal("false", authorization.Overwrite);
        var sdk = new Cloudinary(new Account(settings.CloudName, settings.ApiKey, settings.ApiSecret));
        var canonicalParameters = new SortedDictionary<string, object>(StringComparer.Ordinal)
        {
            ["timestamp"] = authorization.Timestamp,
            ["public_id"] = authorization.PublicId,
            ["overwrite"] = authorization.Overwrite,
        };
        Assert.Equal(new[] { "overwrite", "public_id", "timestamp" }, canonicalParameters.Keys);
        Assert.Equal(sdk.Api.SignParameters(canonicalParameters), authorization.Signature);

        var json = JsonSerializer.Serialize(authorization, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        using var document = JsonDocument.Parse(json);
        var response = document.RootElement;
        Assert.Equal(JsonValueKind.String, response.GetProperty("cloudName").ValueKind);
        Assert.Equal(JsonValueKind.String, response.GetProperty("apiKey").ValueKind);
        Assert.Equal(JsonValueKind.Number, response.GetProperty("timestamp").ValueKind);
        Assert.Equal(authorization.Timestamp, response.GetProperty("timestamp").GetInt64());
        Assert.Equal(authorization.PublicId, response.GetProperty("publicId").GetString());
        Assert.Equal("false", response.GetProperty("overwrite").GetString());
        Assert.Equal(JsonValueKind.String, response.GetProperty("signature").ValueKind);
        Assert.Equal(JsonValueKind.String, response.GetProperty("uploadUrl").ValueKind);
        Assert.Equal(7, response.EnumerateObject().Count());
        Assert.DoesNotContain(settings.ApiSecret, json);
    }

    [Fact]
    public void Canonical_signature_is_independent_of_input_insertion_order()
    {
        var settings = new CloudinaryOptions
        {
            CloudName = "demo",
            ApiKey = "public-key",
            ApiSecret = "private-secret",
        };
        var storage = new CloudinaryImageStorage(Options.Create(settings), TimeProvider.System);
        var authorization = storage.CreateUploadAuthorization(Guid.NewGuid());
        var sdk = new Cloudinary(new Account(settings.CloudName, settings.ApiKey, settings.ApiSecret));
        var timestampFirst = new Dictionary<string, object>
        {
            ["timestamp"] = authorization.Timestamp,
            ["public_id"] = authorization.PublicId,
            ["overwrite"] = authorization.Overwrite,
        };
        var overwriteFirst = new Dictionary<string, object>
        {
            ["overwrite"] = authorization.Overwrite,
            ["public_id"] = authorization.PublicId,
            ["timestamp"] = authorization.Timestamp,
        };

        var firstSignature = sdk.Api.SignParameters(
            new SortedDictionary<string, object>(timestampFirst, StringComparer.Ordinal));
        var secondSignature = sdk.Api.SignParameters(
            new SortedDictionary<string, object>(overwriteFirst, StringComparer.Ordinal));
        Assert.Equal(firstSignature, secondSignature);
        Assert.Equal(firstSignature, authorization.Signature);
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

    private sealed class FixedTimeProvider(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }
}
