using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using FluentValidation;
using FluentValidation.Results;
using Muebleria.Application.Categories;
using Muebleria.Application.Products;
using Muebleria.Domain.Categories;

namespace Muebleria.Application.Catalog;

/// <summary>Validates public filters against the active category before any Product query.</summary>
public sealed partial class CatalogService(ICategoryRepository categories, IProductRepository products) : ICatalogService
{
    /// <summary>Page size used when a visitor omits limit.</summary>
    public const int DefaultPageSize = 12;

    /// <summary>Hard upper bound on public pages.</summary>
    public const int MaxPageSize = 24;

    /// <inheritdoc />
    public async Task<CatalogProductDetailDto> GetProductDetailAsync(string slug, CancellationToken cancellationToken)
    {
        if (!KebabCase.IsValid(slug) || slug.Length > 200)
        {
            throw Invalid("slug", "Product slug must use canonical kebab-case and contain at most 200 characters.");
        }

        var product = await products.GetCatalogDetailBySlugAsync(slug, cancellationToken)
            ?? throw new CatalogProductNotFoundException();
        return CatalogProductDetailDto.FromDomain(product);
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<CatalogCategoryDto>> ListCategoriesAsync(CancellationToken cancellationToken) =>
        (await categories.ListAsync(cancellationToken))
            .OrderBy(category => category.Name, StringComparer.Ordinal)
            .ThenBy(category => category.Id)
            .Select(CatalogCategoryDto.FromDomain).ToArray();

    /// <inheritdoc />
    public async Task<CatalogProductPageDto> ListProductsAsync(
        CatalogProductsRequest request, CancellationToken cancellationToken)
    {
        if (!KebabCase.IsValid(request.Category) || request.Category!.Length > 200)
        {
            throw Invalid("category", "Category must use canonical kebab-case.");
        }

        var limit = ParseLimit(request.Limit);
        var category = await categories.GetBySlugAsync(request.Category!, cancellationToken)
            ?? throw new CatalogCategoryNotFoundException();
        var filters = ValidateFilters(category, request.Filters);
        var fingerprint = CatalogCursor.Fingerprint(category.Id, filters);
        string? afterName = null;
        Guid? afterId = null;
        if (request.Cursor is not null)
        {
            if (!CatalogCursor.TryDecode(request.Cursor, category.Id, fingerprint, out var name, out var id))
            {
                throw Invalid("cursor", "Cursor is invalid for this catalog query.");
            }

            afterName = name;
            afterId = id;
        }

        var slice = await products.ListCatalogPageAsync(
            new CatalogProductQuery(category.Id, limit, filters, afterName, afterId), cancellationToken);
        var nextCursor = slice.HasMore && slice.Items.Count > 0
            ? CatalogCursor.Encode(category.Id, fingerprint, slice.Items[^1].Name, slice.Items[^1].Id)
            : null;
        return new CatalogProductPageDto(slice.Items.Select(CatalogProductDto.FromDomain).ToArray(), nextCursor);
    }

    private static int ParseLimit(string? raw)
    {
        if (raw is null) return DefaultPageSize;
        if (!int.TryParse(raw, NumberStyles.None, CultureInfo.InvariantCulture, out var limit) ||
            limit is < 1 or > MaxPageSize)
        {
            throw Invalid("limit", $"Limit must be between 1 and {MaxPageSize}.");
        }

        return limit;
    }

    private static IReadOnlyList<CatalogFilter> ValidateFilters(
        Category category, IReadOnlyList<CatalogRawFilter> requested)
    {
        var definitions = category.AttributeDefinitions.ToDictionary(attribute => attribute.Key, StringComparer.Ordinal);
        var seen = new HashSet<string>(StringComparer.Ordinal);
        var filters = new List<CatalogFilter>(requested.Count);
        foreach (var raw in requested)
        {
            if (!KebabCase.IsValid(raw.Key) || !seen.Add(raw.Key) ||
                string.IsNullOrWhiteSpace(raw.Value) || raw.Value.Contains('\0'))
            {
                throw Invalid($"filter.{raw.Key}", "Filter key and value must be canonical and non-empty; duplicate filters are not allowed.");
            }

            if (!definitions.TryGetValue(raw.Key, out var definition))
            {
                throw Invalid($"filter.{raw.Key}", "Filter is not defined for this category.");
            }

            if (!definition.IsFilterable)
            {
                throw Invalid($"filter.{raw.Key}", "Filter is not public for this category.");
            }

            var value = definition.DataType switch
            {
                AttributeDataType.Text => JsonSerializer.SerializeToElement(raw.Value),
                AttributeDataType.Number when TryParseNumber(raw.Value, out var number) => number,
                AttributeDataType.Boolean when raw.Value == "true" => JsonSerializer.SerializeToElement(true),
                AttributeDataType.Boolean when raw.Value == "false" => JsonSerializer.SerializeToElement(false),
                _ => throw Invalid($"filter.{raw.Key}", "Filter value does not match its declared type."),
            };
            filters.Add(new CatalogFilter(raw.Key, value));
        }

        return filters;
    }

    private static bool TryParseNumber(string raw, out JsonElement value)
    {
        value = default;
        if (!CanonicalNumber().IsMatch(raw) ||
            !decimal.TryParse(raw, NumberStyles.Float, CultureInfo.InvariantCulture, out var number) ||
            !TryNormalizeNumber(raw, out var original) ||
            !TryNormalizeNumber(number.ToString(CultureInfo.InvariantCulture), out var parsed) || original != parsed)
        {
            return false;
        }

        // Decimal.TryParse can round or underflow. Only accept an exactly representable value.
        // Canonicalize equivalent numeric literals so a cursor also accepts 12, 12.0 or 1.2e1.
        using var document = JsonDocument.Parse(number.ToString("G29", CultureInfo.InvariantCulture));
        value = document.RootElement.Clone();
        return true;
    }

    private static bool TryNormalizeNumber(string raw, out (string Digits, long Exponent) normalized)
    {
        normalized = default;
        var separator = raw.IndexOfAny(['e', 'E']);
        var mantissa = separator < 0 ? raw : raw[..separator];
        var exponent = 0;
        if (separator >= 0 && !int.TryParse(raw[(separator + 1)..],
            NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out exponent)) return false;
        var negative = mantissa.StartsWith('-');
        if (negative) mantissa = mantissa[1..];
        var point = mantissa.IndexOf('.');
        var fractionalDigits = point < 0 ? 0 : mantissa.Length - point - 1;
        var digits = mantissa.Replace(".", "", StringComparison.Ordinal);
        var withoutTrailingZeros = digits.TrimEnd('0');
        var significant = withoutTrailingZeros.TrimStart('0');
        normalized = significant.Length == 0
            ? ("0", 0)
            : ((negative ? "-" : "") + significant,
                (long)exponent - fractionalDigits + digits.Length - withoutTrailingZeros.Length);
        return true;
    }

    private static ValidationException Invalid(string field, string message) =>
        new([new ValidationFailure(field, message)]);

    [GeneratedRegex(@"\A-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?\z", RegexOptions.CultureInvariant)]
    private static partial Regex CanonicalNumber();
}
