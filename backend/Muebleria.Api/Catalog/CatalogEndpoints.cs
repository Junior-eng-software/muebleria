using FluentValidation;
using FluentValidation.Results;
using Muebleria.Application.Catalog;

namespace Muebleria.Api.Catalog;

/// <summary>Anonymous, read-only public catalog routes.</summary>
internal static class CatalogEndpoints
{
    internal static void MapCatalogEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/catalog").AllowAnonymous().WithTags("Catalog");
        group.MapGet("/categories", ListCategoriesAsync).WithName("ListPublicCatalogCategories")
            .Produces<IReadOnlyList<CatalogCategoryDto>>();
        group.MapGet("/products", ListProductsAsync).WithName("ListPublicCatalogProducts")
            .WithDescription("Requires category=<canonical-slug>; optional limit=1..24 (default 12), opaque cursor, and filter.<key>=<value>. Filters use exact Text, invariant exact decimal Number, and canonical true/false Boolean values; all filters are combined with AND.")
            .Produces<CatalogProductPageDto>().ProducesValidationProblem()
            .Produces(StatusCodes.Status404NotFound);
        group.MapGet("/products/{slug}", GetProductDetailAsync).WithName("GetPublicCatalogProductDetail")
            .WithDescription("Requires a canonical product slug (at most 200 characters). Returns only active product photos ordered by SortOrder, then Id.")
            .Produces<CatalogProductDetailDto>().ProducesValidationProblem()
            .Produces(StatusCodes.Status404NotFound);
    }

    private static async Task<IResult> GetProductDetailAsync(
        string slug, ICatalogService service, CancellationToken cancellationToken)
    {
        try
        {
            return Results.Ok(await service.GetProductDetailAsync(slug, cancellationToken));
        }
        catch (ValidationException exception)
        {
            var errors = exception.Errors.GroupBy(failure => failure.PropertyName)
                .ToDictionary(group => group.Key,
                    group => group.Select(failure => failure.ErrorMessage).Distinct().ToArray());
            return Results.ValidationProblem(errors);
        }
        catch (CatalogProductNotFoundException)
        {
            return Results.NotFound();
        }
    }

    private static async Task<IResult> ListCategoriesAsync(
        ICatalogService service, CancellationToken cancellationToken) =>
        Results.Ok(await service.ListCategoriesAsync(cancellationToken));

    private static async Task<IResult> ListProductsAsync(
        HttpRequest request, ICatalogService service, CancellationToken cancellationToken)
    {
        try
        {
            return Results.Ok(await service.ListProductsAsync(ParseRequest(request.Query), cancellationToken));
        }
        catch (ValidationException exception)
        {
            var errors = exception.Errors.GroupBy(failure => failure.PropertyName)
                .ToDictionary(group => group.Key,
                    group => group.Select(failure => failure.ErrorMessage).Distinct().ToArray());
            return Results.ValidationProblem(errors);
        }
        catch (CatalogCategoryNotFoundException)
        {
            return Results.NotFound();
        }
    }

    private static CatalogProductsRequest ParseRequest(IQueryCollection query)
    {
        string? category = null;
        string? limit = null;
        string? cursor = null;
        var filters = new List<CatalogRawFilter>();
        foreach (var parameter in query)
        {
            if (parameter.Value.Count != 1)
            {
                throw Invalid(parameter.Key, "Query parameter must have exactly one value.");
            }

            var value = parameter.Value.ToString();
            if (parameter.Key == "category") category = value;
            else if (parameter.Key == "limit") limit = value;
            else if (parameter.Key == "cursor") cursor = value;
            else if (parameter.Key.StartsWith("filter.", StringComparison.Ordinal))
                filters.Add(new CatalogRawFilter(parameter.Key[7..], value));
            else throw Invalid(parameter.Key, "Query parameter is not supported.");
        }

        return new CatalogProductsRequest(category, limit, cursor, filters);
    }

    private static ValidationException Invalid(string field, string message) =>
        new([new ValidationFailure(field, message)]);
}
