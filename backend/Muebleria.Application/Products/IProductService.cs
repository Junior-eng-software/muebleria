namespace Muebleria.Application.Products;

/// <summary>Defines administrative product use cases.</summary>
public interface IProductService
{
    /// <summary>Lists active products belonging to a required active category.</summary>
    Task<IReadOnlyList<ProductDto>> ListAsync(Guid categoryId, CancellationToken cancellationToken);

    /// <summary>Gets an active product.</summary>
    Task<ProductDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Creates a product.</summary>
    Task<ProductDto> CreateAsync(CreateProductRequest request, CancellationToken cancellationToken);

    /// <summary>Updates a product.</summary>
    Task<ProductDto> UpdateAsync(Guid id, UpdateProductRequest request, CancellationToken cancellationToken);

    /// <summary>Logically deletes a product.</summary>
    Task DeleteAsync(Guid id, CancellationToken cancellationToken);
}
