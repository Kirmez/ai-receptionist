"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import SiteLocaleToggle from "./SiteLocaleToggle";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    heading: "Restablecer tu contraseña",
    submittedMessage:
      "Si esa dirección tiene una cuenta, te hemos enviado un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada (y la carpeta de spam).",
    backToSignIn: "Volver a iniciar sesión",
    intro: "Escribe el email de tu cuenta y te enviaremos un enlace para restablecer tu contraseña.",
    invalidLink: "Ese enlace no es válido o ha caducado. Solicita uno nuevo abajo.",
    email: "Email",
    send: "Enviar enlace",
    sending: "Enviando...",
  },
  en: {
    heading: "Reset your password",
    submittedMessage:
      "If that email has an account, we've sent a link to reset your password. Check your inbox (and spam folder).",
    backToSignIn: "Back to sign in",
    intro: "Enter your account email and we'll send you a link to reset your password.",
    invalidLink: "That reset link is invalid or has expired. Request a new one below.",
    email: "Email",
    send: "Send reset link",
    sending: "Sending...",
  },
};

export default function ForgotPasswordForm({
  invalidLink = false,
  locale = "es",
}: {
  invalidLink?: boolean;
  locale?: SiteLocale;
}) {
  const t = copy[locale];
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);

    try {
      await fetch("/api/admin/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
    } finally {
      // Always show the same confirmation, even if the request itself
      // failed — the endpoint never reveals whether an email exists, and
      // neither should a network hiccup on this form.
      setSubmitted(true);
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 text-black">
      <div className="w-full max-w-sm">
        <SiteLocaleToggle locale={locale} />

        <div className="mt-2 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <Image
            src="/images/small-logo.png"
            alt="AIrila"
            width={512}
            height={512}
            className="mb-4 h-10 w-10 rounded-xl"
          />

          <h1 className="text-2xl font-bold">{t.heading}</h1>

          {submitted ? (
            <>
              <p className="mt-2 text-sm text-gray-600">{t.submittedMessage}</p>
              <Link
                href="/admin/login"
                className="mt-6 inline-block text-sm font-medium text-black underline"
              >
                {t.backToSignIn}
              </Link>
            </>
          ) : (
            <form onSubmit={handleSubmit}>
              <p className="mt-2 text-sm text-gray-600">{t.intro}</p>

              {invalidLink && (
                <p className="mt-3 text-sm text-red-600">{t.invalidLink}</p>
              )}

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={t.email}
                autoComplete="email"
                className="mt-6 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black"
              />

              <button
                type="submit"
                disabled={loading || !email.trim()}
                className="mt-4 w-full rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                {loading ? t.sending : t.send}
              </button>

              <Link
                href="/admin/login"
                className="mt-4 block text-center text-sm text-gray-600 underline"
              >
                {t.backToSignIn}
              </Link>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
