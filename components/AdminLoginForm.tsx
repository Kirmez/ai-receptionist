"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import SiteLocaleToggle from "./SiteLocaleToggle";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    heading: "Acceso de administración",
    subheading: "Inicia sesión con la cuenta de administración de tu clínica.",
    email: "Email",
    password: "Contraseña",
    forgotPassword: "¿Olvidaste tu contraseña?",
    resetSuccess: "Contraseña actualizada. Inicia sesión con tu nueva contraseña.",
    signIn: "Iniciar sesión",
    signingIn: "Iniciando sesión...",
    tooManyAttempts: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
    invalidCredentials: "Credenciales incorrectas",
    loginFailed: "No se pudo iniciar sesión",
  },
  en: {
    heading: "Admin login",
    subheading: "Sign in with your clinic's admin account.",
    email: "Email",
    password: "Password",
    forgotPassword: "Forgot password?",
    resetSuccess: "Password updated. Sign in with your new password.",
    signIn: "Sign in",
    signingIn: "Signing in...",
    tooManyAttempts: "Too many attempts. Please wait a few minutes and try again.",
    invalidCredentials: "Invalid credentials",
    loginFailed: "Login failed",
  },
};

export default function AdminLoginForm({
  resetSuccess = false,
  locale = "es",
}: {
  resetSuccess?: boolean;
  locale?: SiteLocale;
}) {
  const router = useRouter();
  const t = copy[locale];

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      // Signs in via our own server route (app/api/admin/login), not
      // supabase.auth.signInWithPassword() directly from the browser —
      // that call can only ever write session cookies via document.cookie,
      // which the browser refuses to mark httpOnly at all. Going through
      // our server lets the response set a real httpOnly Set-Cookie, and
      // lets this specific endpoint be rate-limited.
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (res.status === 429) {
        throw new Error(t.tooManyAttempts);
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || t.invalidCredentials);
      }

      router.push("/admin/leads");
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : t.loginFailed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 text-black">
      <div className="w-full max-w-sm">
        <SiteLocaleToggle locale={locale} />

        <form
          onSubmit={handleLogin}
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

          <p className="mt-2 text-sm text-gray-600">{t.subheading}</p>

          {resetSuccess && (
            <p className="mt-3 text-sm text-green-700">{t.resetSuccess}</p>
          )}

          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t.email}
            autoComplete="email"
            className="mt-6 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black"
          />

          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t.password}
            autoComplete="current-password"
            className="mt-3 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black"
          />

          <Link
            href="/admin/forgot-password"
            className="mt-2 block text-right text-sm text-gray-600 underline"
          >
            {t.forgotPassword}
          </Link>

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading || !email.trim() || !password.trim()}
            className="mt-4 w-full rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            {loading ? t.signingIn : t.signIn}
          </button>
        </form>
      </div>
    </main>
  );
}
