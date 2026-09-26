using System.Text.Json;
using FluentValidation;
using Muebleria.Domain.Categories;

namespace Muebleria.Application.Products;

/// <summary>Validates the inexpensive shape of product creation input.</summary>
public sealed class CreateProductRequestValidator : AbstractValidator<CreateProductRequest>
{
    /// <summary>Initializes product creation validation rules.</summary>
    public CreateProductRequestValidator()
    {
        RuleFor(request => request.CategoryId).NotEmpty();
        RuleFor(request => request.Name).NotEmpty().MaximumLength(200);
        RuleFor(request => request.Slug).NotEmpty().MaximumLength(200)
            .Must(KebabCase.IsValid).WithMessage("Slug must use canonical kebab-case.");
        RuleFor(request => request.Description).NotNull().Must(BePlainText)
            .WithMessage("Description must be plain text.");
        RuleFor(request => request.Attributes).Must(BeFlatPrimitiveObject)
            .WithMessage("Attributes must be a JSON object with unique keys and string, number, or boolean values.");
    }

    internal static bool BeFlatPrimitiveObject(JsonElement attributes)
    {
        if (attributes.ValueKind != JsonValueKind.Object)
        {
            return false;
        }

        var keys = new HashSet<string>(StringComparer.Ordinal);
        return attributes.EnumerateObject().All(property =>
            keys.Add(property.Name) && property.Value.ValueKind is
                JsonValueKind.String or JsonValueKind.Number or JsonValueKind.True or JsonValueKind.False);
    }

    private static bool BePlainText(string? text) =>
        text is not null && !System.Text.RegularExpressions.Regex.IsMatch(text, "<[/!]?[A-Za-z][^>]*>");
}

/// <summary>Validates the inexpensive shape of product update input.</summary>
public sealed class UpdateProductRequestValidator : AbstractValidator<UpdateProductRequest>
{
    /// <summary>Initializes product update validation rules.</summary>
    public UpdateProductRequestValidator()
    {
        Include(new CreateProductRequestValidatorAdapter());
    }

    private sealed class CreateProductRequestValidatorAdapter : AbstractValidator<UpdateProductRequest>
    {
        public CreateProductRequestValidatorAdapter()
        {
            RuleFor(request => request.CategoryId).NotEmpty();
            RuleFor(request => request.Name).NotEmpty().MaximumLength(200);
            RuleFor(request => request.Slug).NotEmpty().MaximumLength(200)
                .Must(KebabCase.IsValid).WithMessage("Slug must use canonical kebab-case.");
            RuleFor(request => request.Description).NotNull()
                .Must(text => text is not null &&
                    !System.Text.RegularExpressions.Regex.IsMatch(text, "<[/!]?[A-Za-z][^>]*>"))
                .WithMessage("Description must be plain text.");
            RuleFor(request => request.Attributes).Must(CreateProductRequestValidator.BeFlatPrimitiveObject)
                .WithMessage("Attributes must be a JSON object with unique keys and string, number, or boolean values.");
        }
    }
}
