"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AttributeDeleteDialog } from "../../../../../components/admin/categories/attribute-delete-dialog";
import {
  AttributeForm,
  AttributeFormData,
} from "../../../../../components/admin/categories/attribute-form";
import { AttributeList } from "../../../../../components/admin/categories/attribute-list";
import {
  CategoryForm,
  CategoryFormData,
} from "../../../../../components/admin/categories/category-form";
import { Modal } from "../../../../../components/ui/modal";
import {
  categoryRequestMessage,
  validationFieldErrors,
} from "../../../../../lib/admin/category-errors";
import {
  addAttributeDefinition,
  Category,
  getCategory,
  removeAttributeDefinition,
  updateAttributeDefinition,
  updateCategory,
} from "../../../../../lib/admin/categories";
import { ApiError } from "../../../../../lib/api";

export default function EditCategoryPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const [category, setCategory] = useState<Category>();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>();
  const [isNotFound, setIsNotFound] = useState(false);
  const [categoryError, setCategoryError] = useState<string>();
  const [categoryFieldErrors, setCategoryFieldErrors] = useState<
    Record<string, string>
  >({});
  const [isAttrModalOpen, setIsAttrModalOpen] = useState(false);
  const [editingAttr, setEditingAttr] = useState<AttributeFormData>();
  const [attributeError, setAttributeError] = useState<string>();
  const [attributeFieldErrors, setAttributeFieldErrors] = useState<
    Record<string, string>
  >({});
  const [deletingAttr, setDeletingAttr] = useState<AttributeFormData>();
  const [deleteAttributeError, setDeleteAttributeError] = useState<string>();
  const [isRemovingAttribute, setIsRemovingAttribute] = useState(false);

  useEffect(() => {
    let active = true;

    void getCategory(params.id)
      .then((result) => {
        if (active) {
          setCategory(result);
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        if (error instanceof ApiError && error.status === 404) {
          setIsNotFound(true);
        } else {
          setLoadError(categoryRequestMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [params.id]);

  async function handleSaveCategory(data: CategoryFormData) {
    if (!category) {
      return;
    }

    setCategoryError(undefined);
    setCategoryFieldErrors({});

    try {
      const saved = await updateCategory(category.id, {
        name: data.name,
        slug: data.slug || null,
      });
      setCategory(saved);
      return { saved: { name: saved.name, slug: saved.slug } };
    } catch (error) {
      setCategoryFieldErrors(validationFieldErrors(error));
      setCategoryError(categoryRequestMessage(error));
    }
  }

  function openNewAttributeModal() {
    setEditingAttr(undefined);
    setAttributeError(undefined);
    setAttributeFieldErrors({});
    setIsAttrModalOpen(true);
  }

  function openEditAttributeModal(attribute: AttributeFormData) {
    setEditingAttr(attribute);
    setAttributeError(undefined);
    setAttributeFieldErrors({});
    setIsAttrModalOpen(true);
  }

  function closeAttributeModal() {
    setIsAttrModalOpen(false);
    setEditingAttr(undefined);
    setAttributeError(undefined);
    setAttributeFieldErrors({});
  }

  async function handleSaveAttribute(data: AttributeFormData) {
    if (!category) {
      return;
    }

    setAttributeError(undefined);
    setAttributeFieldErrors({});

    try {
      const updatedCategory = editingAttr
        ? await updateAttributeDefinition(category.id, editingAttr.key, {
            name: data.name,
            dataType: data.dataType,
            isFilterable: data.isFilterable,
          })
        : await addAttributeDefinition(category.id, data);
      setCategory(updatedCategory);
      closeAttributeModal();
    } catch (error) {
      setAttributeFieldErrors(validationFieldErrors(error));
      setAttributeError(categoryRequestMessage(error));
    }
  }

  function closeDeleteAttributeDialog() {
    if (!isRemovingAttribute) {
      setDeletingAttr(undefined);
      setDeleteAttributeError(undefined);
    }
  }

  async function handleRemoveAttribute() {
    if (!category || !deletingAttr || isRemovingAttribute) {
      return;
    }

    setDeleteAttributeError(undefined);
    setIsRemovingAttribute(true);

    try {
      await removeAttributeDefinition(category.id, deletingAttr.key);
      setCategory({
        ...category,
        attributes: category.attributes.filter(
          (attribute) => attribute.key !== deletingAttr.key,
        ),
      });
      setDeletingAttr(undefined);
    } catch (error) {
      setDeleteAttributeError(categoryRequestMessage(error));
    } finally {
      setIsRemovingAttribute(false);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-5xl space-y-6 p-6">
        <h1 className="text-2xl font-semibold">Editar categoría</h1>
        <p className="text-gray-500">Cargando categoría...</p>
      </main>
    );
  }

  if (isNotFound) {
    return (
      <main className="mx-auto max-w-5xl space-y-6 p-6">
        <h1 className="text-2xl font-semibold">Categoría no encontrada</h1>
        <p className="text-gray-500">
          La categoría solicitada no existe o fue eliminada.
        </p>
        <button
          type="button"
          onClick={() => router.replace("/admin/categories")}
          className="rounded border px-4 py-2 hover:bg-gray-50"
        >
          Volver al listado
        </button>
      </main>
    );
  }

  if (loadError || !category) {
    return (
      <main className="mx-auto max-w-5xl space-y-6 p-6">
        <h1 className="text-2xl font-semibold">Editar categoría</h1>
        <div
          role="alert"
          className="rounded border border-red-200 bg-red-50 p-4 text-red-600"
        >
          {loadError ?? "No fue posible cargar la categoría."}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      <section className="space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Editar categoría</h1>
          <p className="mt-1 text-sm text-gray-500">
            Modifica el nombre o slug de la categoría.
          </p>
        </div>

        <div className="rounded border bg-white p-6 shadow-sm">
          <CategoryForm
            initialData={{ name: category.name, slug: category.slug }}
            onSubmit={handleSaveCategory}
            onCancelHref="/admin/categories"
            requestError={categoryError}
            fieldErrors={categoryFieldErrors}
          />
        </div>
      </section>

      <section className="space-y-4 border-t pt-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold">Atributos</h2>
            <p className="mt-1 text-sm text-gray-500">
              Define los atributos específicos para los productos de esta
              categoría.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewAttributeModal}
            className="whitespace-nowrap rounded border border-black bg-white px-4 py-2 text-sm font-medium text-black hover:bg-gray-50"
          >
            Añadir atributo
          </button>
        </div>

        <AttributeList
          attributes={category.attributes}
          onEditClick={openEditAttributeModal}
          onDeleteClick={(attribute) => {
            setDeleteAttributeError(undefined);
            setDeletingAttr(attribute);
          }}
        />
      </section>

      <Modal
        isOpen={isAttrModalOpen}
        onClose={closeAttributeModal}
        title={editingAttr ? "Editar atributo" : "Nuevo atributo"}
      >
        <AttributeForm
          initialData={editingAttr}
          isEditing={Boolean(editingAttr)}
          onSubmit={handleSaveAttribute}
          onCancel={closeAttributeModal}
          requestError={attributeError}
          fieldErrors={attributeFieldErrors}
        />
      </Modal>

      <AttributeDeleteDialog
        isOpen={Boolean(deletingAttr)}
        attributeName={deletingAttr?.name ?? ""}
        onConfirm={handleRemoveAttribute}
        onCancel={closeDeleteAttributeDialog}
        isRemoving={isRemovingAttribute}
        error={deleteAttributeError}
      />
    </main>
  );
}
