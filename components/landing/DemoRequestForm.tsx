"use client";

import { useId, useState, type FormEvent } from "react";
import { BRAND_NAME } from "@/constants/landing";

type FormValues = {
  name: string;
  clinic: string;
  email: string;
  phone: string;
  city: string;
  website: string;
  locations: string;
  objective: string;
  contactMethod: string;
  consent: boolean;
};

const initialValues: FormValues = {
  name: "",
  clinic: "",
  email: "",
  phone: "",
  city: "",
  website: "",
  locations: "1",
  objective: "",
  contactMethod: "email",
  consent: false,
};

type Status = "idle" | "submitting" | "success" | "error";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * INTEGRATION POINT: no backend endpoint for demo requests exists yet in
 * this project (the `leads` API models chat-captured leads, not this form's
 * fields). Swap this simulated call for a real request — e.g.
 * `fetch("/api/demo-requests", { method: "POST", body: ... })` — once that
 * endpoint is built.
 */
async function submitDemoRequest(values: FormValues): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  console.info("Demo request captured (frontend-only placeholder):", values);
}

function validate(values: FormValues): Partial<Record<keyof FormValues, string>> {
  const errors: Partial<Record<keyof FormValues, string>> = {};

  if (!values.name.trim()) errors.name = "Indica tu nombre.";
  if (!values.clinic.trim()) errors.clinic = "Indica el nombre de la clínica.";

  if (!values.email.trim()) {
    errors.email = "Indica tu email profesional.";
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Introduce un email válido.";
  }

  if (!values.phone.trim()) errors.phone = "Indica un teléfono de contacto.";
  if (!values.consent) {
    errors.consent = "Necesitamos tu consentimiento para poder contactarte.";
  }

  return errors;
}

export default function DemoRequestForm() {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<
    Partial<Record<keyof FormValues, string>>
  >({});
  const [status, setStatus] = useState<Status>("idle");
  const formId = useId();

  function updateField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setStatus("submitting");

    try {
      await submitDemoRequest(values);
      setStatus("success");
    } catch (error) {
      console.error("Demo request submission failed:", error);
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="rounded-3xl border border-charcoal/10 bg-white/80 p-8 text-center sm:p-10"
      >
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-soft text-rose">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-6 w-6"
          >
            <path d="M4 10.5l3.5 3.5L16 5.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h3 className="font-display mt-4 text-xl text-charcoal">
          Solicitud recibida
        </h3>
        <p className="mt-2 text-sm text-charcoal-soft">
          Gracias, {values.name.split(" ")[0] || ""}. Nos pondremos en
          contacto contigo muy pronto para preparar la demo de{" "}
          {values.clinic || "tu clínica"}.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl border border-charcoal/10 bg-white/80 p-6 sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id={`${formId}-name`}
          label="Nombre"
          error={errors.name}
        >
          <input
            id={`${formId}-name`}
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={(event) => updateField("name", event.target.value)}
            aria-invalid={Boolean(errors.name)}
            className={inputClasses(Boolean(errors.name))}
          />
        </Field>

        <Field id={`${formId}-clinic`} label="Clínica" error={errors.clinic}>
          <input
            id={`${formId}-clinic`}
            type="text"
            autoComplete="organization"
            value={values.clinic}
            onChange={(event) => updateField("clinic", event.target.value)}
            aria-invalid={Boolean(errors.clinic)}
            className={inputClasses(Boolean(errors.clinic))}
          />
        </Field>

        <Field
          id={`${formId}-email`}
          label="Email profesional"
          error={errors.email}
        >
          <input
            id={`${formId}-email`}
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => updateField("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            className={inputClasses(Boolean(errors.email))}
          />
        </Field>

        <Field id={`${formId}-phone`} label="Teléfono" error={errors.phone}>
          <input
            id={`${formId}-phone`}
            type="tel"
            autoComplete="tel"
            value={values.phone}
            onChange={(event) => updateField("phone", event.target.value)}
            aria-invalid={Boolean(errors.phone)}
            className={inputClasses(Boolean(errors.phone))}
          />
        </Field>

        <Field id={`${formId}-city`} label="Ciudad" optional>
          <input
            id={`${formId}-city`}
            type="text"
            autoComplete="address-level2"
            value={values.city}
            onChange={(event) => updateField("city", event.target.value)}
            className={inputClasses(false)}
          />
        </Field>

        <Field id={`${formId}-website`} label="Página web" optional>
          <input
            id={`${formId}-website`}
            type="text"
            inputMode="url"
            placeholder="https://"
            autoComplete="url"
            value={values.website}
            onChange={(event) => updateField("website", event.target.value)}
            className={inputClasses(false)}
          />
        </Field>

        <Field id={`${formId}-locations`} label="Número de ubicaciones">
          <select
            id={`${formId}-locations`}
            value={values.locations}
            onChange={(event) => updateField("locations", event.target.value)}
            className={inputClasses(false)}
          >
            <option value="1">1 ubicación</option>
            <option value="2-3">2-3 ubicaciones</option>
            <option value="4+">4 o más ubicaciones</option>
          </select>
        </Field>

        <Field id={`${formId}-objective`} label="Principal objetivo" optional>
          <select
            id={`${formId}-objective`}
            value={values.objective}
            onChange={(event) => updateField("objective", event.target.value)}
            className={inputClasses(false)}
          >
            <option value="">Selecciona una opción</option>
            <option value="captar-pacientes">Captar más pacientes</option>
            <option value="reducir-llamadas">
              Reducir llamadas y mensajes repetitivos
            </option>
            <option value="reservar-citas">
              Automatizar la reserva de citas
            </option>
            <option value="horario-extendido">
              Atender fuera del horario de la clínica
            </option>
            <option value="otro">Otro</option>
          </select>
        </Field>
      </div>

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-medium text-charcoal">
          Método de contacto preferido
        </legend>
        <div className="flex flex-wrap gap-4">
          {[
            { value: "email", label: "Email" },
            { value: "phone", label: "Teléfono" },
            { value: "whatsapp", label: "WhatsApp" },
          ].map((option) => (
            <label
              key={option.value}
              className="flex items-center gap-2 text-sm text-charcoal-soft"
            >
              <input
                type="radio"
                name={`${formId}-contact-method`}
                value={option.value}
                checked={values.contactMethod === option.value}
                onChange={() => updateField("contactMethod", option.value)}
                className="h-4 w-4 accent-charcoal"
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6">
        <label className="flex items-start gap-3 text-sm text-charcoal-soft">
          <input
            type="checkbox"
            checked={values.consent}
            onChange={(event) => updateField("consent", event.target.checked)}
            aria-invalid={Boolean(errors.consent)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-charcoal"
          />
          <span>
            Acepto ser contactado/a por {BRAND_NAME} sobre esta solicitud de
            demo y he leído la{" "}
            <a
              href="/privacidad"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-charcoal underline decoration-champagne decoration-2 underline-offset-4 hover:text-charcoal-soft"
            >
              política de privacidad
            </a>
            .
          </span>
        </label>
        {errors.consent && (
          <p className="mt-1.5 text-xs text-rose" role="alert">
            {errors.consent}
          </p>
        )}
      </div>

      {status === "error" && (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-rose-soft px-4 py-3 text-sm text-rose"
        >
          No hemos podido enviar tu solicitud. Inténtalo de nuevo o escríbenos
          directamente.
        </p>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-sm font-medium text-ivory transition hover:bg-[#332b26] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {status === "submitting" && (
          <svg
            className="h-4 w-4 animate-spin text-ivory"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            />
          </svg>
        )}
        {status === "submitting" ? "Enviando..." : "Solicitar demo personalizada"}
      </button>
    </form>
  );
}

function inputClasses(hasError: boolean) {
  return `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none transition focus:border-charcoal ${
    hasError ? "border-rose" : "border-charcoal/15"
  }`;
}

function Field({
  id,
  label,
  error,
  optional,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-charcoal">
        {label}
        {optional && (
          <span className="ml-1 font-normal text-charcoal-soft">
            (opcional)
          </span>
        )}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 text-xs text-rose" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
