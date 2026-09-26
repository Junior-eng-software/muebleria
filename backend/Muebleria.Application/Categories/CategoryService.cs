using FluentValidation;
using FluentValidation.Results;
using Muebleria.Domain.Categories;
using Muebleria.Application.Products;

namespace Muebleria.Application.Categories;

/// <summary>
/// Coordinates administrative category use cases through the aggregate root.
/// </summary>
public sealed class CategoryService(
    ICategoryRepository repository,
    IProductRepository products,
    IValidator<CreateCategoryRequest> createValidator,
    IValidator<UpdateCategoryRequest> updateValidator,
    IValidator<CreateAttributeDefinitionRequest> createAttributeValidator,
    IValidator<UpdateAttributeDefinitionRequest> updateAttributeValidator,
    TimeProvider timeProvider) : ICategoryService
{
    /// <inheritdoc />
    public async Task<IReadOnlyList<CategoryDto>> ListAsync(CancellationToken cancellationToken)
    {
        var categories = await repository.ListAsync(cancellationToken);
        return categories.Select(CategoryDto.FromDomain).ToArray();
    }

    /// <inheritdoc />
    public async Task<CategoryDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        var category = await repository.GetByIdAsync(id, cancellationToken);
        return category is null ? null : CategoryDto.FromDomain(category);
    }

    /// <inheritdoc />
    public async Task<CategoryDto> CreateAsync(
        CreateCategoryRequest request,
        CancellationToken cancellationToken)
    {
        await createValidator.ValidateAndThrowAsync(request, cancellationToken);
        var category = Category.Create(request.Name, request.Slug);
        await EnsureSlugAvailableAsync(null, category.Slug, cancellationToken);
        await repository.AddAsync(category, cancellationToken);
        await repository.SaveChangesAsync(cancellationToken);
        return CategoryDto.FromDomain(category);
    }

    /// <inheritdoc />
    public async Task<CategoryDto> UpdateAsync(
        Guid id,
        UpdateCategoryRequest request,
        CancellationToken cancellationToken)
    {
        await updateValidator.ValidateAndThrowAsync(request, cancellationToken);
        var category = await GetRequiredCategoryAsync(id, cancellationToken);
        var candidateSlug = request.Slug is null ? category.Slug : KebabCase.Normalize(request.Slug);
        await EnsureSlugAvailableAsync(id, candidateSlug, cancellationToken);
        category.Update(request.Name, request.Slug);
        await repository.SaveChangesAsync(cancellationToken);
        return CategoryDto.FromDomain(category);
    }

    /// <inheritdoc />
    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var category = await GetRequiredCategoryAsync(id, cancellationToken);
        if (await products.ActiveExistsByCategoryAsync(id, cancellationToken))
        {
            throw new CategoryConflictException("Category has active products. Remove or reassign them before deleting it.");
        }

        category.SoftDelete(timeProvider.GetUtcNow());
        await repository.SaveChangesAsync(cancellationToken);
    }

    /// <inheritdoc />
    public async Task<CategoryDto> AddAttributeAsync(
        Guid id,
        CreateAttributeDefinitionRequest request,
        CancellationToken cancellationToken)
    {
        await createAttributeValidator.ValidateAndThrowAsync(request, cancellationToken);
        var category = await GetRequiredCategoryAsync(id, cancellationToken);
        try
        {
            category.AddAttribute(
                request.Key,
                request.Name,
                ParseDataType(request.DataType),
                request.IsFilterable);
        }
        catch (DuplicateAttributeKeyException exception)
        {
            throw new CategoryConflictException(exception.Message);
        }

        await repository.SaveChangesAsync(cancellationToken);
        return CategoryDto.FromDomain(category);
    }

    /// <inheritdoc />
    public async Task<CategoryDto> UpdateAttributeAsync(
        Guid id,
        string key,
        UpdateAttributeDefinitionRequest request,
        CancellationToken cancellationToken)
    {
        EnsureCanonicalKey(key);
        await updateAttributeValidator.ValidateAndThrowAsync(request, cancellationToken);
        var category = await GetRequiredCategoryAsync(id, cancellationToken);
        var current = category.AttributeDefinitions.SingleOrDefault(attribute => attribute.Key == key);
        if (current is null)
        {
            throw new CategoryResourceNotFoundException($"Attribute '{key}' was not found.");
        }

        var newDataType = ParseDataType(request.DataType);
        if (current.DataType != newDataType &&
            await products.ActiveUsesAttributeKeyAsync(id, key, cancellationToken))
        {
            throw new CategoryConflictException($"Attribute '{key}' is used by active products.");
        }

        if (!category.UpdateAttribute(
            key,
            request.Name,
            newDataType,
            request.IsFilterable))
        {
            throw new CategoryResourceNotFoundException($"Attribute '{key}' was not found.");
        }

        await repository.SaveChangesAsync(cancellationToken);
        return CategoryDto.FromDomain(category);
    }

    /// <inheritdoc />
    public async Task RemoveAttributeAsync(Guid id, string key, CancellationToken cancellationToken)
    {
        EnsureCanonicalKey(key);
        var category = await GetRequiredCategoryAsync(id, cancellationToken);

        if (!category.AttributeDefinitions.Any(attribute => attribute.Key == key))
        {
            throw new CategoryResourceNotFoundException($"Attribute '{key}' was not found.");
        }

        if (await products.ActiveUsesAttributeKeyAsync(id, key, cancellationToken))
        {
            throw new CategoryConflictException($"Attribute '{key}' is used by active products.");
        }

        if (!category.RemoveAttribute(key))
        {
            throw new CategoryResourceNotFoundException($"Attribute '{key}' was not found.");
        }

        await repository.SaveChangesAsync(cancellationToken);
    }

    private async Task<Category> GetRequiredCategoryAsync(Guid id, CancellationToken cancellationToken)
    {
        return await repository.GetByIdAsync(id, cancellationToken)
            ?? throw new CategoryResourceNotFoundException($"Category '{id}' was not found.");
    }

    private async Task EnsureSlugAvailableAsync(
        Guid? excludedId,
        string slug,
        CancellationToken cancellationToken)
    {
        if (await repository.SlugExistsAsync(excludedId, slug, cancellationToken))
        {
            throw new CategoryConflictException($"Category slug '{slug}' already exists.");
        }
    }

    private static AttributeDataType ParseDataType(string dataType)
    {
        return Enum.Parse<AttributeDataType>(dataType, true);
    }

    private static void EnsureCanonicalKey(string key)
    {
        if (!KebabCase.IsValid(key))
        {
            throw new ValidationException(
                [new ValidationFailure("key", "Key must use canonical kebab-case.")]);
        }
    }
}
