namespace Muebleria.Application.Categories;

/// <summary>Indicates that a requested category or owned attribute does not exist.</summary>
public sealed class CategoryResourceNotFoundException(string message) : Exception(message);

/// <summary>Indicates a uniqueness conflict in the requested category operation.</summary>
public sealed class CategoryConflictException(string message) : Exception(message);
