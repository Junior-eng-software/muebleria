#pragma warning disable CS1591
namespace Muebleria.Infrastructure.Images;

/// <summary>Private Cloudinary account settings; never serialized to clients.</summary>
public sealed class CloudinaryOptions
{
    public const string SectionName = "Cloudinary";
    public string CloudName { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public string ApiSecret { get; set; } = string.Empty;
}
