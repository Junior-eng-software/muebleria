"use client";

import { useState } from "react";
import { CategoryForm, CategoryFormData } from "../../../../../components/admin/categories/category-form";
import { AttributeList } from "../../../../../components/admin/categories/attribute-list";
import { AttributeForm, AttributeFormData } from "../../../../../components/admin/categories/attribute-form";
import { AttributeDeleteDialog } from "../../../../../components/admin/categories/attribute-delete-dialog";
import { Modal } from "../../../../../components/ui/modal";

const mockCategory: CategoryFormData = {
  name: "Sillas de comedor",
  slug: "sillas"
};

const mockAttributes: AttributeFormData[] = [
  { key: "material", name: "Material Principal", dataType: "Text", isFilterable: true },
  { key: "peso_max", name: "Peso Máximo (kg)", dataType: "Number", isFilterable: false },
  { key: "apilable", name: "Es Apilable", dataType: "Boolean", isFilterable: true },
];

export default function EditCategoryPage({ params }: { params: { slug: string } }) {
  const [attributes, setAttributes] = useState<AttributeFormData[]>(mockAttributes);
  
  // States for Attribute Management Modal
  const [isAttrModalOpen, setIsAttrModalOpen] = useState(false);
  const [editingAttr, setEditingAttr] = useState<AttributeFormData | null>(null);
  
  // States for Attribute Delete Dialog
  const [deletingAttr, setDeletingAttr] = useState<AttributeFormData | null>(null);

  const handleSaveCategory = (data: CategoryFormData) => {
    console.log("Mock update category", data);
  };

  const handleSaveAttribute = (data: AttributeFormData) => {
    if (editingAttr) {
      setAttributes(attributes.map(a => a.key === data.key ? data : a));
    } else {
      setAttributes([...attributes, data]);
    }
    setIsAttrModalOpen(false);
    setEditingAttr(null);
  };

  const openNewAttributeModal = () => {
    setEditingAttr(null);
    setIsAttrModalOpen(true);
  };

  const openEditAttributeModal = (attr: AttributeFormData) => {
    setEditingAttr(attr);
    setIsAttrModalOpen(true);
  };

  return (
    <main className="p-6 max-w-5xl mx-auto space-y-8">
      {/* Sección: Datos de la categoría */}
      <section className="space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Editar categoría</h1>
          <p className="text-gray-500 text-sm mt-1">
            Modifica el nombre o slug de la categoría.
          </p>
        </div>

        <div className="bg-white border rounded p-6 shadow-sm">
          <CategoryForm 
            initialData={mockCategory}
            onSubmit={handleSaveCategory}
            onCancelHref="/admin/categories"
          />
        </div>
      </section>

      {/* Sección: Atributos dinámicos */}
      <section className="space-y-4 pt-6 border-t">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Atributos</h2>
            <p className="text-gray-500 text-sm mt-1">
              Define los atributos específicos para los productos de esta categoría.
            </p>
          </div>
          <button 
            type="button"
            onClick={openNewAttributeModal}
            className="border border-black text-black bg-white px-4 py-2 rounded text-sm font-medium hover:bg-gray-50 whitespace-nowrap"
          >
            Añadir atributo
          </button>
        </div>

        <AttributeList 
          attributes={attributes}
          onEditClick={openEditAttributeModal}
          onDeleteClick={(attr) => setDeletingAttr(attr)}
        />
      </section>

      {/* Modal para Crear/Editar Atributo */}
      <Modal
        isOpen={isAttrModalOpen}
        onClose={() => setIsAttrModalOpen(false)}
        title={editingAttr ? "Editar atributo" : "Nuevo atributo"}
      >
        <AttributeForm 
          initialData={editingAttr || undefined}
          isEditing={!!editingAttr}
          onSubmit={handleSaveAttribute}
          onCancel={() => setIsAttrModalOpen(false)}
        />
      </Modal>

      {/* Dialog para Retirar Atributo */}
      <AttributeDeleteDialog 
        isOpen={deletingAttr !== null}
        attributeName={deletingAttr?.name || ""}
        onConfirm={() => {
          if (deletingAttr) {
            setAttributes(attributes.filter(a => a.key !== deletingAttr.key));
            setDeletingAttr(null);
          }
        }}
        onCancel={() => setDeletingAttr(null)}
      />
    </main>
  );
}
