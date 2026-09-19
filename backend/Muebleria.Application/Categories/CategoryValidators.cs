using FluentValidation;
using Muebleria.Domain.Categories;

namespace Muebleria.Application.Categories;

/// <summary>Validates category creation input.</summary>
public sealed class CreateCategoryRequestValidator : AbstractValidator<CreateCategoryRequest>
{
    /// <summary>Initializes validation rules.</summary>
    public CreateCategoryRequestValidator()
    {
        RuleFor(request => request.Name).NotEmpty().MaximumLength(200);
        RuleFor(request => request.Slug)
            .Must(KebabCase.IsValid)
            .When(request => request.Slug is not null)
            .WithMessage("Slug must use canonical kebab-case.")
            .MaximumLength(200);
    }
}

/// <summary>Validates category update input.</summary>
public sealed class UpdateCategoryRequestValidator : AbstractValidator<UpdateCategoryRequest>
{
    /// <summary>Initializes validation rules.</summary>
    public UpdateCategoryRequestValidator()
    {
        RuleFor(request => request.Name).NotEmpty().MaximumLength(200);
        RuleFor(request => request.Slug)
            .Must(KebabCase.IsValid)
            .When(request => request.Slug is not null)
            .WithMessage("Slug must use canonical kebab-case.")
            .MaximumLength(200);
    }
}

/// <summary>Validates new attribute-definition input.</summary>
public sealed class CreateAttributeDefinitionRequestValidator
    : AbstractValidator<CreateAttributeDefinitionRequest>
{
    /// <summary>Initializes validation rules.</summary>
    public CreateAttributeDefinitionRequestValidator()
    {
        RuleFor(request => request.Key)
            .NotEmpty()
            .MaximumLength(100)
            .Must(KebabCase.IsValid)
            .WithMessage("Key must use canonical kebab-case.");
        RuleFor(request => request.Name).NotEmpty().MaximumLength(200);
        RuleFor(request => request.DataType)
            .NotEmpty()
            .Must(BeSupportedDataType)
            .WithMessage("DataType must be Text, Number, or Boolean.");
    }

    private static bool BeSupportedDataType(string dataType)
    {
        return Enum.TryParse<AttributeDataType>(dataType, true, out var parsed) && Enum.IsDefined(parsed);
    }
}

/// <summary>Validates attribute-definition update input.</summary>
public sealed class UpdateAttributeDefinitionRequestValidator
    : AbstractValidator<UpdateAttributeDefinitionRequest>
{
    /// <summary>Initializes validation rules.</summary>
    public UpdateAttributeDefinitionRequestValidator()
    {
        RuleFor(request => request.Name).NotEmpty().MaximumLength(200);
        RuleFor(request => request.DataType)
            .NotEmpty()
            .Must(BeSupportedDataType)
            .WithMessage("DataType must be Text, Number, or Boolean.");
    }

    private static bool BeSupportedDataType(string dataType)
    {
        return Enum.TryParse<AttributeDataType>(dataType, true, out var parsed) && Enum.IsDefined(parsed);
    }
}
