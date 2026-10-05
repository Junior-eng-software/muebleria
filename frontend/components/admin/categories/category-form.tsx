"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  useAdminNavigationGuard,
  useRegisterAdminLeaveGuard,
} from "../shell/admin-navigation-guard";

const kebabCasePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio.")
    .max(200, "El nombre no puede superar los 200 caracteres."),
  slug: z
    .string()
    .trim()
    .max(200, "El slug no puede superar los 200 caracteres.")
    .refine(
      (value) => value.length === 0 || kebabCasePattern.test(value),
      "El slug debe usar minúsculas, números y guiones.",
    ),
});

export type CategoryFormData = z.infer<typeof categorySchema>;

export interface CategorySaveResult {
  saved: CategoryFormData;
  redirectTo?: string;
}

interface CategoryFormProps {
  initialData?: CategoryFormData;
  onSubmit: (data: CategoryFormData) => Promise<CategorySaveResult | undefined>;
  onCancelHref: string;
  isSubmitting?: boolean;
  requestError?: string;
  fieldErrors?: Partial<Record<keyof CategoryFormData, string>>;
}

export function CategoryForm({
  initialData,
  onSubmit,
  onCancelHref,
  isSubmitting: isSubmittingOverride,
  requestError,
  fieldErrors,
}: CategoryFormProps) {
  const router = useRouter();
  const { canNavigate } = useAdminNavigationGuard();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: initialData ?? { name: "", slug: "" },
  });
  useRegisterAdminLeaveGuard(isDirty);

  const initialName = initialData?.name ?? "";
  const initialSlug = initialData?.slug ?? "";

  useEffect(() => {
    reset({ name: initialName, slug: initialSlug });
  }, [initialName, initialSlug, reset]);

  const submitting = isSubmitting || Boolean(isSubmittingOverride);
  const nameError = errors.name?.message ?? fieldErrors?.name;
  const slugError = errors.slug?.message ?? fieldErrors?.slug;

  const submit = handleSubmit(async (data) => {
    if (initialData && !isDirty) return;
    const result = await onSubmit(data);
    if (!result) return;
    reset(result.saved);
    if (result.redirectTo) router.replace(result.redirectTo);
  });

  return (
    <form onSubmit={submit} className="max-w-lg space-y-6" noValidate>
      <div className="space-y-4">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium">
            Nombre de la categoría
          </label>
          <input
            id="name"
            type="text"
            autoComplete="off"
            aria-invalid={Boolean(nameError)}
            aria-describedby="name-error"
            className="w-full rounded border p-2 outline-none focus:ring-2 focus:ring-black"
            {...register("name")}
          />
          <p
            id="name-error"
            role={nameError ? "alert" : undefined}
            className="mt-1 min-h-[1.25rem] text-sm text-red-500"
          >
            {nameError}
          </p>
        </div>

        <div>
          <label htmlFor="slug" className="mb-1 block text-sm font-medium">
            Slug
          </label>
          <input
            id="slug"
            type="text"
            autoComplete="off"
            aria-invalid={Boolean(slugError)}
            aria-describedby="slug-error slug-help"
            className="w-full rounded border p-2 outline-none focus:ring-2 focus:ring-black"
            {...register("slug")}
          />
          <p id="slug-help" className="mt-1 text-sm text-gray-500">
            Debe ser único, en minúsculas y sin espacios (ej.
            &quot;sillas-de-oficina&quot;).
          </p>
          <p
            id="slug-error"
            role={slugError ? "alert" : undefined}
            className="min-h-[1.25rem] text-sm text-red-500"
          >
            {slugError}
          </p>
        </div>
      </div>

      {requestError && (
        <p role="alert" className="text-sm text-red-600">
          {requestError}
        </p>
      )}

      <div className="flex justify-end gap-3 border-t pt-4">
        <Link
          href={onCancelHref}
          onClick={(event) => {
            if (
              !canNavigate(() => router.push(onCancelHref), event.currentTarget)
            )
              event.preventDefault();
          }}
          className="rounded border px-4 py-2 hover:bg-gray-50"
        >
          Cancelar
        </Link>
        <button
          type="submit"
          disabled={submitting || (Boolean(initialData) && !isDirty)}
          className="rounded bg-black px-4 py-2 text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {submitting ? "Guardando..." : "Guardar categoría"}
        </button>
      </div>
    </form>
  );
}
