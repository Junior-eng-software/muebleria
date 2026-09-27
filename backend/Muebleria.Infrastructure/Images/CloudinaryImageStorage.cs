#pragma warning disable CS1591
using System.Globalization;
using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.Extensions.Options;
using Muebleria.Application.Products;

namespace Muebleria.Infrastructure.Images;

/// <summary>Uses the official SDK to sign direct uploads and inspect the uploaded asset.</summary>
public sealed class CloudinaryImageStorage(
    IOptions<CloudinaryOptions> options,
    TimeProvider timeProvider) : IImageStorage
{
    private readonly CloudinaryOptions settings = options.Value;

    public UploadAuthorization CreateUploadAuthorization(Guid productId)
    {
        var cloudinary = CreateClient();
        var timestamp = timeProvider.GetUtcNow().ToUnixTimeSeconds();
        var publicId = $"{ProductPrefix(productId)}{Guid.NewGuid():N}";
        var signature = cloudinary.Api.SignParameters(new SortedDictionary<string, object>(StringComparer.Ordinal)
        {
            ["timestamp"] = timestamp,
            ["public_id"] = publicId,
            ["overwrite"] = "false",
        });

        return new UploadAuthorization(
            settings.CloudName, settings.ApiKey, timestamp, publicId, "false", signature,
            $"https://api.cloudinary.com/v1_1/{settings.CloudName}/image/upload");
    }

    public async Task<VerifiedImage> VerifyUploadAsync(
        Guid productId, string publicId, string secureUrl, long version, string signature,
        CancellationToken cancellationToken)
    {
        var cloudinary = CreateClient();
        if (!IsIssuedPublicId(productId, publicId) ||
            !cloudinary.Api.VerifyApiResponseSignature(publicId, version.ToString(CultureInfo.InvariantCulture), signature))
        {
            throw new ImageStorageInvalidAssetException();
        }

        GetResourceResult result;
        try
        {
            result = await cloudinary.GetResourceAsync(
                new GetResourceParams(publicId) { ResourceType = ResourceType.Image, Type = "upload" },
                cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception)
        {
            // SDK exception text may contain request details; never propagate it to the API.
            throw new ImageStorageUnavailableException();
        }

        if (result.Error is not null || result.PublicId != publicId ||
            result.ResourceType != ResourceType.Image || result.Type != "upload" ||
            result.Version != version.ToString(CultureInfo.InvariantCulture) ||
            result.SecureUrl != secureUrl ||
            !Uri.TryCreate(result.SecureUrl, UriKind.Absolute, out var url) ||
            url.Scheme != Uri.UriSchemeHttps)
        {
            throw new ImageStorageInvalidAssetException();
        }

        return new VerifiedImage(publicId, result.SecureUrl, result.Format, result.Bytes);
    }

    private Cloudinary CreateClient()
    {
        if (string.IsNullOrWhiteSpace(settings.CloudName) ||
            !System.Text.RegularExpressions.Regex.IsMatch(settings.CloudName, "^[A-Za-z0-9_-]+$") ||
            string.IsNullOrWhiteSpace(settings.ApiKey) ||
            string.IsNullOrWhiteSpace(settings.ApiSecret))
        {
            throw new ImageStorageUnavailableException();
        }

        return new Cloudinary(new Account(settings.CloudName, settings.ApiKey, settings.ApiSecret));
    }

    private static string ProductPrefix(Guid productId) =>
        $"muebleria/products/{productId:N}/";

    private bool IsIssuedPublicId(Guid productId, string publicId)
    {
        var prefix = ProductPrefix(productId);
        return publicId.StartsWith(prefix, StringComparison.Ordinal) &&
            Guid.TryParseExact(publicId[prefix.Length..], "N", out _);
    }
}
