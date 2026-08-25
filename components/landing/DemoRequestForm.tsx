"use client";

import { useId, useState, type FormEvent } from "react";
import { BRAND_NAME } from "@/constants/landing";
import { localePrefix, type SiteLocale } from "@/lib/i18n/site";

type FormValues = {
  name: string;
  clinic: string;
  email: string;
  phone: string;
  objective: string;
  contactMethod: string;
  consent: boolean;
};

const initialValues: FormValues = {
  name: "",
  clinic: "",
  email: "",
  phone: "",
  objective: "",
  contactMethod: "email",
  consent: false,
};

type Status = "idle" | "submitting" | "success" | "error";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const copy = {
  es: {
    nameLabel: "Nombre",
    clinicLabel: "Clínica",
    emailLabel: "Email profesional",
    phoneLabel: "Teléfono",
    objectiveLabel: "Principal objetivo",
    optional: "opcional",
    objectivePlaceholder: "Selecciona una opción",
    objectiveOptions: [
      { value: "captar-pacientes", label: "Captar más pacientes" },
      { value: "reducir-llamadas", label: "Reducir llamadas y mensajes repetitivos" },
      { value: "reservar-citas", label: "Automatizar la reserva de citas" },
      { value: "horario-extendido", label: "Atender fuera del horario de la clínica" },
      { value: "otro", label: "Otro" },
    ],
    contactMethodLegend: "Método de contacto preferido",
    contactMethods: [
      { value: "email", label: "Email" },
      { value: "phone", label: "Teléfono" },
      { value: "whatsapp", label: "WhatsApp" },
    ],
    consentPrefix: "Acepto ser contactado/a por",
    consentSuffix: "sobre esta solicitud de demo y he leído la",
    privacyPolicy: "política de privacidad",
    submitError:
      "No hemos podido enviar tu solicitud. Inténtalo de nuevo o escríbenos directamente.",
    submit: "Solicitar demo personalizada",
    submitting: "Enviando...",
    successTitle: "Solicitud recibida",
    successBody: (name: string, clinic: string) =>
      `Gracias, ${name}. Nos pondremos en contacto contigo muy pronto para preparar la demo de ${clinic}.`,
    successClinicFallback: "tu clínica",
    errors: {
      name: "Indica tu nombre.",
      clinic: "Indica el nombre de la clínica.",
      emailRequired: "Indica tu email profesional.",
      emailInvalid: "Introduce un email válido.",
      phone: "Indica un teléfono de contacto.",
      consent: "Necesitamos tu consentimiento para poder contactarte.",
    },
  },
  en: {
    nameLabel: "Name",
    clinicLabel: "Clinic",
    emailLabel: "Work email",
    phoneLabel: "Phone",
    objectiveLabel: "Main goal",
    optional: "optional",
    objectivePlaceholder: "Select an option",
    objectiveOptions: [
      { value: "captar-pacientes", label: "Capture more patients" },
      { value: "reducir-llamadas", label: "Reduce repetitive calls and messages" },
      { value: "reservar-citas", label: "Automate appointment booking" },
      { value: "horario-extendido", label: "Cover hours outside the clinic's schedule" },
      { value: "otro", label: "Other" },
    ],
    contactMethodLegend: "Preferred contact method",
    contactMethods: [
      { value: "email", label: "Email" },
      { value: "phone", label: "Phone" },
      { value: "whatsapp", label: "WhatsApp" },
    ],
    consentPrefix: "I agree to be contacted by",
    consentSuffix: "about this demo request and I've read the",
    privacyPolicy: "privacy policy",
    submitError:
      "We couldn't send your request. Please try again or email us directly.",
    submit: "Request a personalized demo",
    submitting: "Sending...",
    successTitle: "Request received",
    successBody: (name: string, clinic: string) =>
      `Thank you, ${name}. We'll be in touch shortly to set up the demo for ${clinic}.`,
    successClinicFallback: "your clinic",
    errors: {
      name: "Please enter your name.",
      clinic: "Please enter your clinic's name.",
      emailRequired: "Please enter your work email.",
      emailInvalid: "Please enter a valid email.",
      phone: "Please enter a contact phone number.",
      consent: "We need your consent so we can contact you.",
    },
  },
};

async function submitDemoRequest(values: FormValues): Promise<void> {
  const res = await fetch("/api/demo-requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Could not send demo request");
  }
}

function validate(
  values: FormValues,
  t: (typeof copy)["es"],
): Partial<Record<keyof FormValues, string>> {
  const errors: Partial<Record<keyof FormValues, string>> = {};

  if (!values.name.trim()) errors.name = t.errors.name;
  if (!values.clinic.trim()) errors.clinic = t.errors.clinic;

  if (!values.email.trim()) {
    errors.email = t.errors.emailRequired;
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = t.errors.emailInvalid;
  }

  if (!values.phone.trim()) errors.phone = t.errors.phone;
  if (!values.consent) {
    errors.consent = t.errors.consent;
  }

  return errors;
}

export default function DemoRequestForm({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const t = copy[locale];
  const prefix = localePrefix(locale);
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

    const nextErrors = validate(values, t);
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
          {t.successTitle}
        </h3>
        <p className="mt-2 text-sm text-charcoal-soft">
          {t.successBody(
            values.name.split(" ")[0] || "",
            values.clinic || t.successClinicFallback,
          )}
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
          label={t.nameLabel}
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

        <Field id={`${formId}-clinic`} label={t.clinicLabel} error={errors.clinic}>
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
          label={t.emailLabel}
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

        <Field id={`${formId}-phone`} label={t.phoneLabel} error={errors.phone}>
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

        <Field
          id={`${formId}-objective`}
          label={t.objectiveLabel}
          optional
          optionalLabel={t.optional}
          className="sm:col-span-2"
        >
          <select
            id={`${formId}-objective`}
            value={values.objective}
            onChange={(event) => updateField("objective", event.target.value)}
            className={inputClasses(false)}
          >
            <option value="">{t.objectivePlaceholder}</option>
            {t.objectiveOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-medium text-charcoal">
          {t.contactMethodLegend}
        </legend>
        <div className="flex flex-wrap gap-4">
          {t.contactMethods.map((option) => (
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
            {t.consentPrefix} {BRAND_NAME} {t.consentSuffix}{" "}
            <a
              href={`${prefix}/privacidad`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-charcoal underline decoration-champagne decoration-2 underline-offset-4 hover:text-charcoal-soft"
            >
              {t.privacyPolicy}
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
          {t.submitError}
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
        {status === "submitting" ? t.submitting : t.submit}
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
  optionalLabel,
  className = "",
  children,
}: {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
  optionalLabel?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-charcoal">
        {label}
        {optional && (
          <span className="ml-1 font-normal text-charcoal-soft">
            ({optionalLabel})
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
