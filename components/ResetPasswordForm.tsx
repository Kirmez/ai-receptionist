"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import SiteLocaleToggle from "./SiteLocaleToggle";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    heading: "Elige una nueva contraseña",
    hint: "Al menos 8 caracteres. Después tendrás que volver a iniciar sesión.",
    newPassword: "Nueva contraseña",
    confirmPassword: "Confirma la nueva contraseña",
    passwordsDontMatch: "Las contraseñas no coinciden.",
    save: "Guardar contraseña",
    saving: "Guardando...",
    genericError: "No se pudo actualizar la contraseña.",
  },
  en: {
    heading: "Choose a new password",
    hint: "At least 8 characters. You'll be asked to sign in again afterwards.",
    newPassword: "New password",
    confirmPassword: "Confirm new password",
    passwordsDontMatch: "Passwords don't match.",
    save: "Save new password",
    saving: "Saving...",
    genericError: "Could not update password.",
  },
};

export default function ResetPasswordForm({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const router = useRouter();
  const t = copy[locale];

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError(t.passwordsDontMatch);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || t.genericError);
      }

      router.push("/admin/login?reset=success");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.genericError);
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 text-black">
      <div className="w-full max-w-sm">
        <SiteLocaleToggle locale={locale} />

        <form
          onSubmit={handleSubmit}
          className="mt-2 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          <Image
            src="/images/small-logo.png"
            alt="AIrila"
            width={512}
            height={512}
            className="mb-4 h-10 w-10 rounded-xl"
          />

          <h1 className="text-2xl font-bold">{t.heading}</h1>

          <p className="mt-2 text-sm text-gray-600">{t.hint}</p>

          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t.newPassword}
            autoComplete="new-password"
            className="mt-6 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black"
          />

          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder={t.confirmPassword}
            autoComplete="new-password"
            className="mt-3 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black"
          />

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading || password.length < 8 || !confirmPassword}
            className="mt-4 w-full rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            {loading ? t.saving : t.save}
          </button>
        </form>
      </div>
    </main>
  );
}
