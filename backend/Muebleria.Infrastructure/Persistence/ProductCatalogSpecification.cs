using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Muebleria.Application.Catalog;
using Muebleria.Domain.Products;

namespace Muebleria.Infrastructure.Persistence;

/// <summary>Composes the validated catalog request into one server-side EF query.</summary>
internal sealed class ProductCatalogSpecification
{
    private readonly Guid categoryId;
    private readonly IReadOnlyList<CatalogFilter> filters;
    private readonly string? afterName;
    private readonly Guid? afterId;
    private readonly int limit;

    private ProductCatalogSpecification(
        Guid categoryId, IReadOnlyList<CatalogFilter> filters,
        string? afterName, Guid? afterId, int limit)
    {
        this.categoryId = categoryId;
        this.filters = filters;
        this.afterName = afterName;
        this.afterId = afterId;
        this.limit = limit;
    }

    internal IQueryable<Product> Apply(IQueryable<Product> source)
    {
        var query = source.Where(product => product.CategoryId == categoryId);
        foreach (var filter in filters)
        {
            var contained = JsonSerializer.Serialize(
                new Dictionary<string, JsonElement> { [filter.Key] = filter.Value });
            query = query.Where(product => EF.Functions.JsonContains(product.Attributes, contained));
        }

        if (afterName is not null && afterId.HasValue)
        {
            var name = afterName;
            var id = afterId.Value;
            query = query.Where(product =>
                product.Name.CompareTo(name) > 0 ||
                (product.Name == name && product.Id.CompareTo(id) > 0));
        }

        return query.OrderBy(product => product.Name).ThenBy(product => product.Id).Take(limit + 1);
    }

    /// <summary>The only builder; it cannot construct a query outside this specification.</summary>
    internal sealed class Builder(Guid categoryId)
    {
        private IReadOnlyList<CatalogFilter> filters = [];
        private string? afterName;
        private Guid? afterId;
        private int limit;

        internal Builder WithFilters(IReadOnlyList<CatalogFilter> values)
        {
            filters = values;
            return this;
        }

        internal Builder After(string? name, Guid? id)
        {
            afterName = name;
            afterId = id;
            return this;
        }

        internal Builder WithLimit(int value)
        {
            limit = value;
            return this;
        }

        internal ProductCatalogSpecification Build() =>
            new(categoryId, filters, afterName, afterId, limit);
    }
}
