using System.Globalization;
using System.Text;

namespace Muebleria.Domain.Categories;

/// <summary>
/// Provides the single normalization strategy used by category slugs and attribute keys.
/// </summary>
public static class KebabCase
{
    /// <summary>
    /// Normalizes text to lowercase ASCII kebab-case.
    /// </summary>
    /// <param name="value">The text to normalize.</param>
    /// <returns>The normalized value.</returns>
    public static string Normalize(string value)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(value);

        var decomposed = value.Trim().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(decomposed.Length);
        var separatorPending = false;

        foreach (var character in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            if (character is >= 'A' and <= 'Z')
            {
                AppendCharacter(builder, (char)(character + ('a' - 'A')), ref separatorPending);
            }
            else if (character is >= 'a' and <= 'z' or >= '0' and <= '9')
            {
                AppendCharacter(builder, character, ref separatorPending);
            }
            else if (builder.Length > 0)
            {
                separatorPending = true;
            }
        }

        if (builder.Length == 0)
        {
            throw new ArgumentException("The value must contain at least one letter or number.", nameof(value));
        }

        return builder.ToString();
    }

    /// <summary>
    /// Determines whether a value is already in canonical kebab-case.
    /// </summary>
    public static bool IsValid(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return false;
        }

        try
        {
            return string.Equals(value, Normalize(value), StringComparison.Ordinal);
        }
        catch (ArgumentException)
        {
            return false;
        }
    }

    private static void AppendCharacter(StringBuilder builder, char character, ref bool separatorPending)
    {
        if (separatorPending && builder.Length > 0)
        {
            builder.Append('-');
        }

        builder.Append(character);
        separatorPending = false;
    }
}
