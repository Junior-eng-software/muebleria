namespace Muebleria.Domain.Categories;

/// <summary>
/// Represents a violation of the attribute-key uniqueness invariant inside a category.
/// </summary>
public sealed class DuplicateAttributeKeyException(string key)
    : InvalidOperationException($"An attribute with key '{key}' already exists in this category.");
