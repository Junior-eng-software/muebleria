using System.Text.Json;
using FluentValidation;
using Muebleria.Application.Products;
using Muebleria.Application.Catalog;
using Muebleria.Domain.Products;

namespace Muebleria.Application.Tests;

public sealed class ProductPhotoServiceTests
{
    private static readonly string Url = "https://res.cloudinary.com/demo/image/upload/photo.jpg";

    [Theory]
    [InlineData("image/jpeg", "photo.jpg")]
    [InlineData("image/png", "photo.png")]
    [InlineData("image/webp", "photo.webp")]
    public async Task Signature_accepts_supported_images(string contentType, string fileName)
    {
        var (service, product, _, storage) = Setup();
        var result = await service.CreateUploadAuthorizationAsync(product.Id,
            new UploadSignatureRequest(contentType, 1024, fileName), default);
        Assert.Equal("public-id", result.PublicId);
        Assert.Equal(1, storage.SignCalls);
    }

    [Theory]
    [InlineData("image/svg+xml", 1024, "photo.svg")]
    [InlineData("image/jpeg", 0, "photo.jpg")]
    [InlineData("image/png", 10485761, "photo.png")]
    [InlineData("image/png", 1024, "photo.gif")]
    [InlineData("image/png", 1024, "photo.jpg")]
    public async Task Signature_rejects_invalid_declared_metadata(string contentType, long bytes, string fileName)
    {
        var (service, product, _, storage) = Setup();
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.CreateUploadAuthorizationAsync(product.Id,
                new UploadSignatureRequest(contentType, bytes, fileName), default));
        Assert.Equal(0, storage.SignCalls);
    }

    [Fact]
    public async Task Signature_requires_active_product_and_free_slot()
    {
        var (service, product, _, storage) = Setup();
        await Assert.ThrowsAsync<ProductResourceNotFoundException>(() =>
            service.CreateUploadAuthorizationAsync(Guid.NewGuid(),
                new UploadSignatureRequest("image/jpeg", 1, null), default));

        for (var index = 0; index < 8; index++)
        {
            product.AddPhoto(Url, $"existing-{index}", null, index);
        }

        await Assert.ThrowsAsync<ProductConflictException>(() =>
            service.CreateUploadAuthorizationAsync(product.Id,
                new UploadSignatureRequest("image/jpeg", 1, null), default));
        product.SoftDeletePhoto(product.Photos.First().Id, DateTimeOffset.UtcNow);
        Assert.NotNull(await service.CreateUploadAuthorizationAsync(product.Id,
            new UploadSignatureRequest("image/jpeg", 1, null), default));
        product.SoftDelete(DateTimeOffset.UtcNow);
        await Assert.ThrowsAsync<ProductResourceNotFoundException>(() =>
            service.CreateUploadAuthorizationAsync(product.Id,
                new UploadSignatureRequest("image/jpeg", 1, null), default));
        Assert.Equal(1, storage.SignCalls);
    }

    [Fact]
    public async Task Register_is_idempotent_and_soft_delete_leaves_remote_untouched()
    {
        var (service, product, repo, storage) = Setup();
        var request = new RegisterProductPhotoRequest("photo-id", Url, 1, "signature", "Pata", 2);
        var created = await service.RegisterAsync(product.Id, request, default);
        Assert.True(created.Created);
        Assert.Equal(1, repo.SaveCount);
        Assert.Equal(1, storage.VerifyCalls);

        var retried = await service.RegisterAsync(product.Id, request, default);
        Assert.False(retried.Created);
        Assert.Equal(created.Photo.Id, retried.Photo.Id);
        Assert.Equal(1, repo.SaveCount);
        Assert.Single(await service.ListAsync(product.Id, default));

        await Assert.ThrowsAsync<ProductConflictException>(() =>
            service.RegisterAsync(product.Id, request with { SortOrder = 3 }, default));
        await service.DeleteAsync(product.Id, created.Photo.Id, default);
        Assert.Empty(await service.ListAsync(product.Id, default));
        Assert.Equal(0, storage.DestroyCalls);
        Assert.Equal(2, repo.SaveCount);
        await Assert.ThrowsAsync<ProductConflictException>(() =>
            service.RegisterAsync(product.Id, request, default));
        product.SoftDelete(DateTimeOffset.UtcNow);
        await Assert.ThrowsAsync<ProductResourceNotFoundException>(() =>
            service.RegisterAsync(product.Id, request, default));
        await Assert.ThrowsAsync<ProductResourceNotFoundException>(() =>
            service.ListAsync(product.Id, default));
    }

    [Fact]
    public async Task Register_rejects_unverified_or_invalid_real_asset()
    {
        var (service, product, repo, storage) = Setup();
        var request = new RegisterProductPhotoRequest("photo-id", Url, 1, "signature", null, 0);
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.RegisterAsync(product.Id, request with { SecureUrl = "http://example.test/image.jpg" }, default));
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.RegisterAsync(product.Id, request with { SortOrder = -1 }, default));

        storage.Reject = true;
        await Assert.ThrowsAsync<ImageStorageInvalidAssetException>(() =>
            service.RegisterAsync(product.Id, request, default));
        storage.Reject = false;

        foreach (var bad in new[]
        {
            new VerifiedImage("photo-id", Url, "gif", 100),
            new VerifiedImage("photo-id", Url, "jpg", 10485761),
            new VerifiedImage("different", Url, "jpg", 100),
            new VerifiedImage("photo-id", "https://elsewhere.test/a.jpg", "jpg", 100),
        })
        {
            storage.Result = bad;
            await Assert.ThrowsAsync<ImageStorageInvalidAssetException>(() =>
                service.RegisterAsync(product.Id, request, default));
        }

        Assert.Equal(0, repo.SaveCount);
        Assert.Empty(product.Photos);
    }

    [Fact]
    public async Task Register_rejects_ninth_photo_and_missing_product()
    {
        var (service, product, _, storage) = Setup();
        for (var index = 0; index < 8; index++)
        {
            product.AddPhoto(Url, $"existing-{index}", null, index);
        }

        var request = new RegisterProductPhotoRequest("photo-id", Url, 1, "signature", null, 0);
        await Assert.ThrowsAsync<ProductConflictException>(() =>
            service.RegisterAsync(product.Id, request, default));
        await Assert.ThrowsAsync<ProductResourceNotFoundException>(() =>
            service.RegisterAsync(Guid.NewGuid(), request, default));
        Assert.Equal(0, storage.VerifyCalls);
    }

    [Fact]
    public async Task List_is_sorted_and_delete_missing_photo_returns_not_found()
    {
        var (service, product, _, _) = Setup();
        var second = product.AddPhoto(Url, "second", null, 3);
        var first = product.AddPhoto(Url, "first", null, 1);
        Assert.Equal(new[] { first.Id, second.Id },
            (await service.ListAsync(product.Id, default)).Select(photo => photo.Id));
        await Assert.ThrowsAsync<ProductResourceNotFoundException>(() =>
            service.DeleteAsync(product.Id, Guid.NewGuid(), default));
    }

    private static (ProductPhotoService Service, Product Product, Photos Repo, Storage Storage) Setup()
    {
        using var json = JsonDocument.Parse("{}");
        var product = Product.Create(Guid.NewGuid(), "Mesa", "mesa", "", json.RootElement);
        var repo = new Photos(product);
        var storage = new Storage();
        var service = new ProductPhotoService(repo, storage,
            new UploadSignatureRequestValidator(), new RegisterProductPhotoRequestValidator(), TimeProvider.System);
        return (service, product, repo, storage);
    }

    private sealed class Photos(Product product) : IProductRepository
    {
        public Task<Product?> GetCatalogDetailBySlugAsync(string slug, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public int SaveCount { get; private set; }
        public Task<Product?> GetWithPhotosAsync(Guid id, CancellationToken cancellationToken) =>
            Task.FromResult<Product?>(product.Id == id && !product.IsDeleted ? product : null);
        public Task<ProductPhoto?> FindPhotoByPublicIdAsync(string publicId, CancellationToken cancellationToken) =>
            Task.FromResult(product.Photos.SingleOrDefault(photo => photo.PublicId == publicId));
        public Task SaveChangesAsync(CancellationToken cancellationToken)
        {
            SaveCount++;
            return Task.CompletedTask;
        }

        public Task<TResult> ExecutePhotoMutationAsync<TResult>(
            Guid productId, Func<CancellationToken, Task<TResult>> operation, CancellationToken cancellationToken) =>
            operation(cancellationToken);

        public Task<Product?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
            GetWithPhotosAsync(id, cancellationToken);
        public Task<IReadOnlyList<Product>> ListByCategoryAsync(Guid categoryId, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<Product>>([product]);
        public Task<CatalogProductSlice> ListCatalogPageAsync(CatalogProductQuery query, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
        public Task<bool> SlugExistsAsync(Guid? excludedId, string slug, CancellationToken cancellationToken) =>
            Task.FromResult(false);
        public Task<bool> ActiveUsesAttributeKeyAsync(Guid categoryId, string key, CancellationToken cancellationToken) =>
            Task.FromResult(false);
        public Task<bool> ActiveExistsByCategoryAsync(Guid categoryId, CancellationToken cancellationToken) =>
            Task.FromResult(false);
        public Task AddAsync(Product value, CancellationToken cancellationToken) => Task.CompletedTask;
    }

    private sealed class Storage : IImageStorage
    {
        public int SignCalls { get; private set; }
        public int VerifyCalls { get; private set; }
        public int DestroyCalls => 0;
        public bool Reject { get; set; }
        public VerifiedImage? Result { get; set; }

        public UploadAuthorization CreateUploadAuthorization(Guid productId)
        {
            SignCalls++;
            return new UploadAuthorization("cloud", "key", 1, "public-id", "false", "signed", "https://api.cloudinary.com/upload");
        }

        public Task<VerifiedImage> VerifyUploadAsync(Guid productId, string publicId, string secureUrl,
            long version, string signature, CancellationToken cancellationToken)
        {
            VerifyCalls++;
            if (Reject)
            {
                throw new ImageStorageInvalidAssetException();
            }

            return Task.FromResult(Result ?? new VerifiedImage(publicId, secureUrl, "jpg", 1024));
        }
    }
}
