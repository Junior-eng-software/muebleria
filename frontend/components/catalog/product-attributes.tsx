/** Presentation fallback only: the public detail contract has no attribute labels. */
export function humanizeKey(key: string): string {
  const spaced = key.replace(/[-_]/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

interface ProductAttributesProps {
  attributes: Record<string, string | number | boolean>;
}

/**
 * Renders product attributes as a specification grid.
 *
 * `humanizeKey` is only a presentational fallback. All keys are shown;
 * Categories cannot supply labels for non-filterable attributes.
 */
export function ProductAttributes({ attributes }: ProductAttributesProps) {
  const entries = Object.entries(attributes);
  if (entries.length === 0) return null;

  return (
    <section aria-label="Especificaciones">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
        Especificaciones
      </h2>
      <dl className="mt-3 divide-y divide-gray-100">
        {entries.map(([key, value]) => (
          <div
            key={key}
            className="flex items-baseline justify-between gap-4 py-2.5 text-sm"
          >
            <dt className="font-medium text-gray-600">{humanizeKey(key)}</dt>
            <dd className="text-right text-gray-900">{formatValue(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function formatValue(value: string | number | boolean): string {
  if (typeof value === "boolean") return value ? "Sí" : "No";
  return String(value);
}
