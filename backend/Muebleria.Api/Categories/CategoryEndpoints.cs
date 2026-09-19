using FluentValidation;
using Muebleria.Application.Categories;
using Muebleria.Infrastructure.Identity;

namespace Muebleria.Api.Categories;

internal static class CategoryEndpoints
{
    private const string BasePath = "/api/v1/admin/categories";

    internal static void MapCategoryEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup(BasePath)
            .RequireAuthorization(AuthorizationPolicies.AdminOnly);

        group.MapGet("/", ListAsync);
        group.MapGet("/{id:guid}", GetByIdAsync);
        group.MapPost("/", CreateAsync);
        group.MapPut("/{id:guid}", UpdateAsync);
        group.MapDelete("/{id:guid}", DeleteAsync);
        group.MapPost("/{id:guid}/attributes", AddAttributeAsync);
        group.MapPut("/{id:guid}/attributes/{key}", UpdateAttributeAsync);
        group.MapDelete("/{id:guid}/attributes/{key}", RemoveAttributeAsync);
    }

    private static async Task<IResult> ListAsync(
        ICategoryService service,
        CancellationToken cancellationToken)
    {
        return Results.Ok(await service.ListAsync(cancellationToken));
    }

    private static async Task<IResult> GetByIdAsync(
        Guid id,
        ICategoryService service,
        CancellationToken cancellationToken)
    {
        var category = await service.GetByIdAsync(id, cancellationToken);
        return category is null ? Results.NotFound() : Results.Ok(category);
    }

    private static Task<IResult> CreateAsync(
        CreateCategoryRequest request,
        ICategoryService service,
        CancellationToken cancellationToken)
    {
        return ExecuteAsync(async () =>
        {
            var category = await service.CreateAsync(request, cancellationToken);
            return Results.Created($"{BasePath}/{category.Id}", category);
        });
    }

    private static Task<IResult> UpdateAsync(
        Guid id,
        UpdateCategoryRequest request,
        ICategoryService service,
        CancellationToken cancellationToken)
    {
        return ExecuteAsync(async () => Results.Ok(
            await service.UpdateAsync(id, request, cancellationToken)));
    }

    private static Task<IResult> DeleteAsync(
        Guid id,
        ICategoryService service,
        CancellationToken cancellationToken)
    {
        return ExecuteAsync(async () =>
        {
            await service.DeleteAsync(id, cancellationToken);
            return Results.NoContent();
        });
    }

    private static Task<IResult> AddAttributeAsync(
        Guid id,
        CreateAttributeDefinitionRequest request,
        ICategoryService service,
        CancellationToken cancellationToken)
    {
        return ExecuteAsync(async () =>
        {
            var category = await service.AddAttributeAsync(id, request, cancellationToken);
            return Results.Created($"{BasePath}/{id}/attributes/{request.Key}", category);
        });
    }

    private static Task<IResult> UpdateAttributeAsync(
        Guid id,
        string key,
        UpdateAttributeDefinitionRequest request,
        ICategoryService service,
        CancellationToken cancellationToken)
    {
        return ExecuteAsync(async () => Results.Ok(
            await service.UpdateAttributeAsync(id, key, request, cancellationToken)));
    }

    private static Task<IResult> RemoveAttributeAsync(
        Guid id,
        string key,
        ICategoryService service,
        CancellationToken cancellationToken)
    {
        return ExecuteAsync(async () =>
        {
            await service.RemoveAttributeAsync(id, key, cancellationToken);
            return Results.NoContent();
        });
    }

    private static async Task<IResult> ExecuteAsync(Func<Task<IResult>> operation)
    {
        try
        {
            return await operation();
        }
        catch (ValidationException exception)
        {
            var errors = exception.Errors
                .GroupBy(failure => failure.PropertyName)
                .ToDictionary(
                    group => group.Key,
                    group => group.Select(failure => failure.ErrorMessage).Distinct().ToArray());
            return Results.ValidationProblem(errors);
        }
        catch (CategoryResourceNotFoundException)
        {
            return Results.NotFound();
        }
        catch (CategoryConflictException exception)
        {
            return Results.Conflict(new { error = exception.Message });
        }
    }
}
