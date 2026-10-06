using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace Muebleria.Application.Catalog;

/// <summary>Versioned, query-bound keyset cursor. It carries no secret or SQL.</summary>
internal static class CatalogCursor
{
    private sealed record Payload(int Version, Guid CategoryId, string Fingerprint, string Name, Guid Id);

    internal static string Fingerprint(Guid categoryId, IReadOnlyList<CatalogFilter> filters)
    {
        var canonical = new StringBuilder(categoryId.ToString("N"));
        foreach (var filter in filters.OrderBy(filter => filter.Key, StringComparer.Ordinal))
        {
            canonical.Append('\n').Append(filter.Key).Append('=').Append(filter.Value.GetRawText());
        }

        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(canonical.ToString())));
    }

    internal static string Encode(Guid categoryId, string fingerprint, string name, Guid id)
    {
        var bytes = JsonSerializer.SerializeToUtf8Bytes(new Payload(1, categoryId, fingerprint, name, id));
        return Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }

    internal static bool TryDecode(
        string encoded, Guid categoryId, string fingerprint, out string name, out Guid id)
    {
        name = string.Empty;
        id = Guid.Empty;
        if (encoded.Length is < 1 or > 2048 ||
            encoded.Any(character => !char.IsAsciiLetterOrDigit(character) && character is not ('-' or '_')))
        {
            return false;
        }

        try
        {
            var base64 = encoded.Replace('-', '+').Replace('_', '/');
            var bytes = Convert.FromBase64String(base64.PadRight((base64.Length + 3) / 4 * 4, '='));
            var payload = JsonSerializer.Deserialize<Payload>(bytes);
            if (payload is null || payload.Version != 1 || payload.CategoryId != categoryId ||
                !string.Equals(payload.Fingerprint, fingerprint, StringComparison.Ordinal) ||
                string.IsNullOrWhiteSpace(payload.Name) || payload.Name.Length > 200 ||
                payload.Id == Guid.Empty || Encode(payload.CategoryId, payload.Fingerprint, payload.Name, payload.Id) != encoded)
            {
                return false;
            }

            name = payload.Name;
            id = payload.Id;
            return true;
        }
        catch (FormatException)
        {
            return false;
        }
        catch (JsonException)
        {
            return false;
        }
    }
}
