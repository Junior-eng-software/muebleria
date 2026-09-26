#pragma warning disable CS1591
namespace Muebleria.Application.Products;

/// <summary>Signs direct browser uploads and validates the uploaded asset without receiving its bytes.</summary>
public interface IImageStorage
{
    UploadAuthorization CreateUploadAuthorization(Guid productId);
    Task<VerifiedImage> VerifyUploadAsync(
        Guid productId, string publicId, string secureUrl, long version, string signature,
        CancellationToken cancellationToken);
}
