"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ApiError, login } from "../../../../lib/api";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "El email es obligatorio.")
    .email("Ingresa un email válido."),
  password: z.string().min(1, "La contraseña es obligatoria."),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const [requestError, setRequestError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginForm) {
    setRequestError(undefined);

    try {
      await login(values.email, values.password);
      router.replace("/admin");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setRequestError("Las credenciales no son válidas.");
      } else if (error instanceof ApiError && error.status === 429) {
        setRequestError(
          "Demasiados intentos. Espera un momento antes de volver a intentarlo.",
        );
      } else if (error instanceof ApiError && error.status === 400) {
        setRequestError("Revisa los datos ingresados.");
      } else {
        setRequestError("No fue posible iniciar sesión. Inténtalo de nuevo.");
      }
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full max-w-sm space-y-4"
        noValidate
      >
        <h1 className="text-xl font-semibold">Acceso administrativo</h1>
        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...register("email")}
            className="block w-full border p-2"
          />
          {errors.email && <p role="alert">{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            {...register("password")}
            className="block w-full border p-2"
          />
          {errors.password && <p role="alert">{errors.password.message}</p>}
        </div>
        {requestError && <p role="alert">{requestError}</p>}
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-black px-4 py-2 text-white"
        >
          {isSubmitting ? "Iniciando sesión..." : "Iniciar sesión"}
        </button>
      </form>
    </main>
  );
}
