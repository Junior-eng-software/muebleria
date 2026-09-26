using FluentValidation;
using Muebleria.Application.Products;
using Muebleria.Infrastructure.Identity;

namespace Muebleria.Api.Products;

internal static class ProductPhotoEndpoints
{
    private const string BasePath = "/api/v1/admin/products";

    internal static void MapProductPhotoEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup(BasePath).RequireAuthorization(AuthorizationPolicies.AdminOnly);
        group.MapPost("/{productId:guid}/photos/upload-signature", SignAsync);
        group.MapPost("/{productId:guid}/photos", RegisterAsync);
        group.MapGet("/{productId:guid}/photos", ListAsync);
        group.MapDelete("/{productId:guid}/photos/{photoId:guid}", DeleteAsync);
    }

    private static Task<IResult> SignAsync(
        Guid productId, UploadSignatureRequest request, IProductPhotoService service, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => Results.Ok(
            await service.CreateUploadAuthorizationAsync(productId, request, cancellationToken)));

    private static Task<IResult> RegisterAsync(
        Guid productId, RegisterProductPhotoRequest request, IProductPhotoService service, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            var result = await service.RegisterAsync(productId, request, cancellationToken);
            return result.Created
                ? Results.Created($"{BasePath}/{productId}/photos/{result.Photo.Id}", result.Photo)
                : Results.Ok(result.Photo);
        });

    private static Task<IResult> ListAsync(
        Guid productId, IProductPhotoService service, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => Results.Ok(await service.ListAsync(productId, cancellationToken)));

    private static Task<IResult> DeleteAsync(
        Guid productId, Guid photoId, IProductPhotoService service, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            await service.DeleteAsync(productId, photoId, cancellationToken);
            return Results.NoContent();
        });

    private static async Task<IResult> ExecuteAsync(Func<Task<IResult>> operation)
    {
        try
        {
            return await operation();
        }
        catch (ValidationException exception)
        {
            var errors = exception.Errors.GroupBy(failure => failure.PropertyName)
                .ToDictionary(group => group.Key,
                    group => group.Select(failure => failure.ErrorMessage).Distinct().ToArray());
            return Results.ValidationProblem(errors);
        }
        catch (ProductResourceNotFoundException)
        {
            return Results.NotFound();
        }
        catch (ProductConflictException exception)
        {
            return Results.Conflict(new { error = exception.Message });
        }
        catch (ImageStorageInvalidAssetException)
        {
            return Results.BadRequest(new { error = "The uploaded image could not be verified." });
        }
        catch (ImageStorageUnavailableException)
        {
            return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
        }
    }
}
