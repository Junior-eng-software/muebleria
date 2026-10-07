"use client";

import { useState } from "react";

import type { CatalogProductPhoto } from "../../lib/catalog-types";

interface ProductGalleryProps {
  photos: CatalogProductPhoto[];
  productName: string;
}

export function ProductGallery({ photos, productName }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (photos.length === 0) {
    return <ProductGalleryEmpty />;
  }

  // ISR/refresh may replace the photos while this client component stays mounted.
  const activeIndex = selectedIndex < photos.length ? selectedIndex : 0;
  const selected = photos[activeIndex];

  return (
    <div className="space-y-3">
      {/* Main image */}
      <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
        <div className="flex aspect-[4/3] items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selected.url}
            alt={
              selected.partLabel
                ? `${productName} — ${selected.partLabel}`
                : productName
            }
            className="h-full w-full object-contain"
          />
        </div>
        {selected.partLabel && (
          <span className="absolute bottom-3 left-3 rounded-md bg-white/90 px-2.5 py-1 text-xs font-medium text-gray-700 shadow-sm backdrop-blur-sm">
            {selected.partLabel}
          </span>
        )}
      </div>

      {/* Thumbnails */}
      {photos.length > 1 && (
        <ProductThumbnailList
          photos={photos}
          selectedIndex={activeIndex}
          productName={productName}
          onSelect={setSelectedIndex}
        />
      )}
    </div>
  );
}

/** Empty gallery placeholder — shown when the product has 0 photos. */
function ProductGalleryEmpty() {
  return (
    <div
      className="flex aspect-[4/3] flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center"
      data-testid="gallery-empty"
    >
      <svg
        className="mb-3 h-12 w-12 text-gray-300"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="1"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z"
        />
      </svg>
      <p className="text-sm text-gray-500">
        Este producto aún no tiene fotografías disponibles.
      </p>
    </div>
  );
}

/** Thumbnail strip — horizontal scroll on mobile. */
interface ProductThumbnailListProps {
  photos: CatalogProductPhoto[];
  selectedIndex: number;
  productName: string;
  onSelect: (index: number) => void;
}

function ProductThumbnailList({
  photos,
  selectedIndex,
  productName,
  onSelect,
}: ProductThumbnailListProps) {
  return (
    <div
      className="flex gap-2 overflow-x-auto pb-1"
      role="group"
      aria-label="Miniaturas del producto"
    >
      {photos.map((photo, index) => {
        const isSelected = index === selectedIndex;
        const label = photo.partLabel
          ? `Ver ${photo.partLabel}`
          : `Ver foto ${index + 1}`;
        return (
          <button
            key={photo.id}
            type="button"
            onClick={() => onSelect(index)}
            aria-label={label}
            aria-pressed={isSelected}
            className={`relative flex-shrink-0 overflow-hidden rounded-md border-2 transition-all focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 ${isSelected ? "border-gray-900 ring-1 ring-gray-900" : "border-gray-200 hover:border-gray-400"} `}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt={
                photo.partLabel
                  ? `${productName} — ${photo.partLabel}`
                  : `${productName} — foto ${index + 1}`
              }
              className="h-16 w-16 object-cover sm:h-20 sm:w-20"
            />
          </button>
        );
      })}
    </div>
  );
}
