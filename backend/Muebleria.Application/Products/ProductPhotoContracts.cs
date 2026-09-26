#pragma warning disable CS1591
using Muebleria.Domain.Products;

namespace Muebleria.Application.Products;

public sealed record UploadSignatureRequest(string ContentType, long SizeBytes, string? FileName);

/// <summary>Only these signed fields, plus the file, are sent directly to Cloudinary.</summary>
public sealed record UploadAuthorization(
    string CloudName, string ApiKey, long Timestamp, string PublicId,
    string Overwrite, string Signature, string UploadUrl);

public sealed record RegisterProductPhotoRequest(
    string PublicId, string SecureUrl, long Version, string Signature, string? PartLabel, int SortOrder);

public sealed record ProductPhotoDto(
    Guid Id, Guid ProductId, string SecureUrl, string PublicId, string? PartLabel, int SortOrder)
{
    internal static ProductPhotoDto FromDomain(ProductPhoto photo) =>
        new(photo.Id, photo.ProductId, photo.SecureUrl, photo.PublicId, photo.PartLabel, photo.SortOrder);
}

public sealed record RegisterProductPhotoResult(ProductPhotoDto Photo, bool Created);

public sealed record VerifiedImage(string PublicId, string SecureUrl, string Format, long SizeBytes);
