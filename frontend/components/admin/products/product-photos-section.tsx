import { useState, useRef } from "react";
import { ProductPhotoData, ProductPhotoCard } from "./product-photo-card";

interface ProductPhotosSectionProps {
  initialPhotos?: ProductPhotoData[];
}

export function ProductPhotosSection({ initialPhotos = [] }: ProductPhotosSectionProps) {
  const [photos, setPhotos] = useState<ProductPhotoData[]>(initialPhotos);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const MAX_PHOTOS = 8;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Simulate mock upload
    const newPhotos: ProductPhotoData[] = Array.from(files).map((file, index) => ({
      id: `mock-id-${Date.now()}-${index}`,
      secureUrl: URL.createObjectURL(file), // create local preview
      sortOrder: photos.length + index,
      state: "uploading",
    }));

    const availableSlots = MAX_PHOTOS - photos.length;
    const photosToAdd = newPhotos.slice(0, availableSlots);
    
    if (photosToAdd.length > 0) {
      setPhotos(prev => [...prev, ...photosToAdd]);
      
      // Simulate finish upload after 1.5s
      photosToAdd.forEach(photo => {
        setTimeout(() => {
          setPhotos(current => 
            current.map(p => p.id === photo.id ? { ...p, state: "success" } : p)
          );
        }, 1500);
      });
    }
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      // Create a mock event to reuse handleFileSelect logic
      const mockEvent = {
        target: { files: e.dataTransfer.files }
      } as unknown as React.ChangeEvent<HTMLInputElement>;
      
      handleFileSelect(mockEvent);
    }
  };

  const removePhoto = (id: string) => {
    setPhotos(prev => {
      const filtered = prev.filter(p => p.id !== id);
      // Re-adjust sortOrders to maintain sequence 0, 1, 2...
      return filtered.map((p, index) => ({ ...p, sortOrder: index }));
    });
  };

  const movePhotoDown = (id: string) => {
    const index = photos.findIndex(p => p.id === id);
    if (index > 0) {
      const newPhotos = [...photos];
      const temp = newPhotos[index - 1].sortOrder;
      newPhotos[index - 1].sortOrder = newPhotos[index].sortOrder;
      newPhotos[index].sortOrder = temp;
      
      // sort array by new sortOrder
      newPhotos.sort((a, b) => a.sortOrder - b.sortOrder);
      setPhotos(newPhotos);
    }
  };

  const movePhotoUp = (id: string) => {
    const index = photos.findIndex(p => p.id === id);
    if (index < photos.length - 1) {
      const newPhotos = [...photos];
      const temp = newPhotos[index + 1].sortOrder;
      newPhotos[index + 1].sortOrder = newPhotos[index].sortOrder;
      newPhotos[index].sortOrder = temp;
      
      // sort array by new sortOrder
      newPhotos.sort((a, b) => a.sortOrder - b.sortOrder);
      setPhotos(newPhotos);
    }
  };

  const isAtCapacity = photos.length >= MAX_PHOTOS;

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end border-b pb-2 gap-2">
        <div>
          <h2 className="text-lg font-medium text-gray-900">Fotografías del producto</h2>
          <p className="text-sm text-gray-500 mt-1">Sube hasta 8 imágenes en formato JPG, PNG o WebP (máx. 10 MB cada una).</p>
        </div>
        <div className="text-sm font-medium text-gray-600 bg-gray-100 px-2 py-1 rounded self-start sm:self-auto">
          {photos.length} / {MAX_PHOTOS}
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div 
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors 
          ${isAtCapacity ? 'bg-gray-50 border-gray-200 opacity-60' : 'hover:bg-gray-50 hover:border-black cursor-pointer'}`}
        onDragOver={isAtCapacity ? undefined : handleDragOver}
        onDrop={isAtCapacity ? undefined : handleDrop}
        onClick={() => !isAtCapacity && fileInputRef.current?.click()}
      >
        <div className="mx-auto w-12 h-12 text-gray-400 mb-3">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-gray-900 font-medium">Arrastra imágenes aquí o haz clic para seleccionar</p>
        <p className="text-sm text-gray-500 mt-1">Solo JPG, PNG o WebP</p>
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/jpeg, image/png, image/webp" 
          multiple
          disabled={isAtCapacity}
          onChange={handleFileSelect}
        />
      </div>

      {/* Grid of photos */}
      {photos.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-6">
          {photos.map((photo, index) => (
            <ProductPhotoCard 
              key={photo.id} 
              photo={photo} 
              isFirst={index === 0}
              isLast={index === photos.length - 1}
              onRemove={removePhoto}
              onMoveDown={movePhotoDown}
              onMoveUp={movePhotoUp}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500 text-sm">
          Aún no se han añadido fotografías.
        </div>
      )}
    </section>
  );
}
