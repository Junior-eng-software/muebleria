namespace Muebleria.Application.Products;

/// <summary>Indicates that a product or its active category was not found.</summary>
public sealed class ProductResourceNotFoundException(string message) : Exception(message);

/// <summary>Indicates a conflicting product slug or persistence constraint.</summary>
public sealed class ProductConflictException(string message) : Exception(message);
