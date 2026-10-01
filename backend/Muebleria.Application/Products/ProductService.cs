using FluentValidation;
using FluentValidation.Results;
using Muebleria.Application.Categories;
using Muebleria.Domain.Products;

namespace Muebleria.Application.Products;

/// <summary>Coordinates protected product use cases and validates the complete final attribute set.</summary>
public sealed class ProductService(
    IProductRepository products,
    ICategoryRepository categories,
    ProductAttributeValidation attributeValidation,
    IValidator<CreateProductRequest> createValidator,
    IValidator<UpdateProductRequest> updateValidator,
    TimeProvider timeProvider) : IProductService
{
    /// <inheritdoc />
    public async Task<IReadOnlyList<ProductDto>> ListAsync(Guid categoryId, CancellationToken cancellationToken)
    {
        if (categoryId == Guid.Empty)
        {
            throw new ValidationException(
                [new ValidationFailure(nameof(CreateProductRequest.CategoryId), "CategoryId must not be empty.")]);
        }

        _ = await categories.GetByIdAsync(categoryId, cancellationToken)
            ?? throw new ProductResourceNotFoundException($"Category '{categoryId}' was not found.");
        return (await products.ListByCategoryAsync(categoryId, cancellationToken))
            .Select(ProductDto.FromDomain).ToArray();
    }

    /// <inheritdoc />
    public async Task<ProductDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        var product = await products.GetByIdAsync(id, cancellationToken);
        return product is null ? null : ProductDto.FromDomain(product);
    }

    /// <inheritdoc />
    public async Task<ProductDto> CreateAsync(CreateProductRequest request, CancellationToken cancellationToken)
    {
        await createValidator.ValidateAndThrowAsync(request, cancellationToken);
        await attributeValidation.ValidateAsync(request.CategoryId, request.Attributes, cancellationToken);
        await EnsureSlugAvailableAsync(null, request.Slug, cancellationToken);
        var product = Product.Create(request.CategoryId, request.Name, request.Slug, request.Description, request.Attributes);
        await products.AddAsync(product, cancellationToken);
        await products.SaveChangesAsync(cancellationToken);
        return ProductDto.FromDomain(product);
    }

    /// <inheritdoc />
    public async Task<ProductDto> UpdateAsync(Guid id, UpdateProductRequest request, CancellationToken cancellationToken)
    {
        await updateValidator.ValidateAndThrowAsync(request, cancellationToken);
        var product = await GetRequiredAsync(id, cancellationToken);
        await attributeValidation.ValidateAsync(request.CategoryId, request.Attributes, cancellationToken);
        await EnsureSlugAvailableAsync(id, request.Slug, cancellationToken);
        product.Update(request.CategoryId, request.Name, request.Slug, request.Description, request.Attributes);
        await products.SaveChangesAsync(cancellationToken);
        return ProductDto.FromDomain(product);
    }

    /// <inheritdoc />
    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var product = await GetRequiredAsync(id, cancellationToken);
        product.SoftDelete(timeProvider.GetUtcNow());
        await products.SaveChangesAsync(cancellationToken);
    }

    private async Task<Product> GetRequiredAsync(Guid id, CancellationToken cancellationToken) =>
        await products.GetByIdAsync(id, cancellationToken)
            ?? throw new ProductResourceNotFoundException($"Product '{id}' was not found.");

    private async Task EnsureSlugAvailableAsync(Guid? excludedId, string slug, CancellationToken cancellationToken)
    {
        if (await products.SlugExistsAsync(excludedId, slug, cancellationToken))
        {
            throw new ProductConflictException($"Product slug '{slug}' already exists.");
        }
    }
}
