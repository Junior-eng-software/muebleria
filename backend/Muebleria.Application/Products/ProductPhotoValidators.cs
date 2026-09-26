#pragma warning disable CS1591
using FluentValidation;

namespace Muebleria.Application.Products;

public sealed class UploadSignatureRequestValidator : AbstractValidator<UploadSignatureRequest>
{
    public const long MaxSizeBytes = 10 * 1024 * 1024;

    public UploadSignatureRequestValidator()
    {
        RuleFor(request => request.ContentType)
            .Must(type => type is "image/jpeg" or "image/jpg" or "image/png" or "image/webp")
            .WithMessage("Only JPEG, PNG and WebP images are supported.");
        RuleFor(request => request.SizeBytes).InclusiveBetween(1, MaxSizeBytes);
        RuleFor(request => request.FileName).Must((request, fileName) =>
        {
            if (fileName is null)
            {
                return true;
            }

            var extension = Path.GetExtension(fileName).ToLowerInvariant();
            return request.ContentType switch
            {
                "image/jpeg" or "image/jpg" => extension is ".jpg" or ".jpeg",
                "image/png" => extension == ".png",
                "image/webp" => extension == ".webp",
                _ => false,
            };
        }).WithMessage("File extension must match the supported image content type.");
    }
}

public sealed class RegisterProductPhotoRequestValidator : AbstractValidator<RegisterProductPhotoRequest>
{
    public RegisterProductPhotoRequestValidator()
    {
        RuleFor(request => request.PublicId).NotEmpty().MaximumLength(300);
        RuleFor(request => request.SecureUrl).Must(url =>
            Uri.TryCreate(url, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps)
            .WithMessage("SecureUrl must be an HTTPS URL.");
        RuleFor(request => request.SecureUrl).MaximumLength(2048);
        RuleFor(request => request.Version).GreaterThan(0);
        RuleFor(request => request.Signature).NotEmpty();
        RuleFor(request => request.SortOrder).GreaterThanOrEqualTo(0);
        RuleFor(request => request.PartLabel).MaximumLength(100);
    }
}
