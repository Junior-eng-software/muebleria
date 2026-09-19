namespace Muebleria.Application.Categories;

/// <summary>Defines administrative category use cases.</summary>
public interface ICategoryService
{
    /// <summary>Lists active categories.</summary>
    Task<IReadOnlyList<CategoryDto>> ListAsync(CancellationToken cancellationToken);

    /// <summary>Gets an active category by identifier.</summary>
    Task<CategoryDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Creates a category.</summary>
    Task<CategoryDto> CreateAsync(CreateCategoryRequest request, CancellationToken cancellationToken);

    /// <summary>Updates category details.</summary>
    Task<CategoryDto> UpdateAsync(Guid id, UpdateCategoryRequest request, CancellationToken cancellationToken);

    /// <summary>Logically deletes a category.</summary>
    Task DeleteAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Adds an owned attribute definition.</summary>
    Task<CategoryDto> AddAttributeAsync(
        Guid id,
        CreateAttributeDefinitionRequest request,
        CancellationToken cancellationToken);

    /// <summary>Updates an owned attribute while preserving its stable key.</summary>
    Task<CategoryDto> UpdateAttributeAsync(
        Guid id,
        string key,
        UpdateAttributeDefinitionRequest request,
        CancellationToken cancellationToken);

    /// <summary>Removes an owned attribute definition.</summary>
    Task RemoveAttributeAsync(Guid id, string key, CancellationToken cancellationToken);
}
