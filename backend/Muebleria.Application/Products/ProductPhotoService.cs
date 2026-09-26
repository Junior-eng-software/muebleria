#pragma warning disable CS1591
using FluentValidation;
using Muebleria.Domain.Products;

namespace Muebleria.Application.Products;

public interface IProductPhotoService
{
    Task<UploadAuthorization> CreateUploadAuthorizationAsync(Guid productId, UploadSignatureRequest request, CancellationToken cancellationToken);
    Task<RegisterProductPhotoResult> RegisterAsync(Guid productId, RegisterProductPhotoRequest request, CancellationToken cancellationToken);
    Task<IReadOnlyList<ProductPhotoDto>> ListAsync(Guid productId, CancellationToken cancellationToken);
    Task DeleteAsync(Guid productId, Guid photoId, CancellationToken cancellationToken);
}

/// <summary>Coordinates child-image operations through the Product aggregate.</summary>
public sealed class ProductPhotoService(
    IProductRepository products,
    IImageStorage storage,
    IValidator<UploadSignatureRequest> uploadValidator,
    IValidator<RegisterProductPhotoRequest> registerValidator,
    TimeProvider timeProvider) : IProductPhotoService
{
    public async Task<UploadAuthorization> CreateUploadAuthorizationAsync(
        Guid productId, UploadSignatureRequest request, CancellationToken cancellationToken)
    {
        await uploadValidator.ValidateAndThrowAsync(request, cancellationToken);
        var product = await GetRequiredAsync(productId, cancellationToken);
        EnsureCapacity(product);
        return storage.CreateUploadAuthorization(productId);
    }

    public async Task<RegisterProductPhotoResult> RegisterAsync(
        Guid productId, RegisterProductPhotoRequest request, CancellationToken cancellationToken)
    {
        await registerValidator.ValidateAndThrowAsync(request, cancellationToken);
        var current = await GetRequiredAsync(productId, cancellationToken);
        var existing = await products.FindPhotoByPublicIdAsync(request.PublicId, cancellationToken);
        if (existing is not null)
        {
            return ExistingOrConflict(existing, productId, request);
        }

        EnsureCapacity(current);
        var verified = await storage.VerifyUploadAsync(
            productId, request.PublicId, request.SecureUrl, request.Version, request.Signature, cancellationToken);
        if (verified.PublicId != request.PublicId || verified.SecureUrl != request.SecureUrl ||
            !AllowedFormat(verified.Format) || verified.SizeBytes is <= 0 or > UploadSignatureRequestValidator.MaxSizeBytes)
        {
            throw new ImageStorageInvalidAssetException();
        }

        try
        {
            return await products.ExecutePhotoMutationAsync(productId, async token =>
            {
                var product = await GetRequiredAsync(productId, token);
                var afterLock = await products.FindPhotoByPublicIdAsync(request.PublicId, token);
                if (afterLock is not null)
                {
                    return ExistingOrConflict(afterLock, productId, request);
                }

                EnsureCapacity(product);
                var photo = product.AddPhoto(verified.SecureUrl, verified.PublicId, request.PartLabel, request.SortOrder);
                await products.SaveChangesAsync(token);
                return new RegisterProductPhotoResult(ProductPhotoDto.FromDomain(photo), true);
            }, cancellationToken);
        }
        catch (ProductConflictException)
        {
            var raced = await products.FindPhotoByPublicIdAsync(request.PublicId, cancellationToken);
            if (raced is not null)
            {
                return ExistingOrConflict(raced, productId, request);
            }

            throw;
        }
    }

    public async Task<IReadOnlyList<ProductPhotoDto>> ListAsync(Guid productId, CancellationToken cancellationToken)
    {
        var product = await GetRequiredAsync(productId, cancellationToken);
        return product.Photos.Where(photo => !photo.IsDeleted)
            .OrderBy(photo => photo.SortOrder).ThenBy(photo => photo.Id)
            .Select(ProductPhotoDto.FromDomain).ToArray();
    }

    public async Task DeleteAsync(Guid productId, Guid photoId, CancellationToken cancellationToken)
    {
        await products.ExecutePhotoMutationAsync(productId, async token =>
        {
            var product = await GetRequiredAsync(productId, token);
            if (!product.SoftDeletePhoto(photoId, timeProvider.GetUtcNow()))
            {
                throw new ProductResourceNotFoundException("Product photo was not found.");
            }

            await products.SaveChangesAsync(token);
            return true;
        }, cancellationToken);
    }

    private async Task<Product> GetRequiredAsync(Guid productId, CancellationToken cancellationToken) =>
        await products.GetWithPhotosAsync(productId, cancellationToken)
            ?? throw new ProductResourceNotFoundException("Product was not found.");

    private static void EnsureCapacity(Product product)
    {
        if (product.Photos.Count(photo => !photo.IsDeleted) >= Product.MaxActivePhotos)
        {
            throw new ProductConflictException("A product cannot have more than eight active photos.");
        }
    }

    private static bool AllowedFormat(string format) =>
        format is "jpg" or "jpeg" or "png" or "webp";

    private static RegisterProductPhotoResult ExistingOrConflict(
        ProductPhoto existing, Guid productId, RegisterProductPhotoRequest request)
    {
        if (existing.IsDeleted || existing.ProductId != productId ||
            existing.SecureUrl != request.SecureUrl ||
            existing.PartLabel != (string.IsNullOrWhiteSpace(request.PartLabel) ? null : request.PartLabel.Trim()) ||
            existing.SortOrder != request.SortOrder)
        {
            throw new ProductConflictException("Cloudinary public ID is reserved for a different photo.");
        }

        return new RegisterProductPhotoResult(ProductPhotoDto.FromDomain(existing), false);
    }
}

public sealed class ImageStorageInvalidAssetException() : Exception("The Cloudinary upload could not be verified.");
public sealed class ImageStorageUnavailableException() : Exception("Image storage is unavailable.");
