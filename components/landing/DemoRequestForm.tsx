"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Check, LoaderCircle } from "lucide-react";
import { buttonClasses } from "./ui/Button";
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
    objectiveLabel: "¿Qué quieres mejorar?",
    optional: "opcional",
    contactMethodLegend: "¿Cómo prefieres que te contactemos?",
    contactMethods: [
      { value: "email", label: "Email" },
      { value: "phone", label: "Teléfono" },
      { value: "whatsapp", label: "WhatsApp" },
    ],
    consentPrefix: "He leído la",
    consentSuffix: "y acepto que me contactéis sobre esta solicitud.",
    privacyPolicy: "política de privacidad",
    submitError:
      "No hemos podido enviar tu solicitud. Inténtalo de nuevo o escríbenos directamente.",
    submit: "Solicitar demo",
    submitting: "Enviando...",
    successTitle: "Solicitud recibida",
    successBody:
      "Te escribimos en menos de 24 h laborables para agendar una demo de 20 minutos.",
    errors: {
      name: "Indica tu nombre.",
      clinic: "Indica el nombre de la clínica.",
      emailRequired: "Indica tu email profesional.",
      emailInvalid: "Introduce un email válido.",
      phone: "Indica un teléfono para poder llamarte o escribirte por WhatsApp.",
      consent: "Marca esta casilla para que podamos contactarte.",
    },
  },
  en: {
    nameLabel: "Name",
    clinicLabel: "Clinic",
    emailLabel: "Work email",
    phoneLabel: "Phone",
    objectiveLabel: "What would you like to improve?",
    optional: "optional",
    contactMethodLegend: "How should we contact you?",
    contactMethods: [
      { value: "email", label: "Email" },
      { value: "phone", label: "Phone" },
      { value: "whatsapp", label: "WhatsApp" },
    ],
    consentPrefix: "I've read the",
    consentSuffix: "and agree to be contacted about this request.",
    privacyPolicy: "privacy policy",
    submitError:
      "We couldn't send your request. Please try again or email us directly.",
    submit: "Request a demo",
    submitting: "Sending...",
    successTitle: "Request received",
    successBody:
      "We'll write to you within 24 working hours to schedule a 20-minute demo.",
    errors: {
      name: "Please enter your name.",
      clinic: "Please enter your clinic's name.",
      emailRequired: "Please enter your work email.",
      emailInvalid: "Please enter a valid email.",
      phone: "Please enter a phone number so we can call or WhatsApp you.",
      consent: "Tick this box so we can contact you.",
    },
  },
};

/** The phone is only asked for (and sent) when it's how they want to be contacted. */
function needsPhone(values: FormValues): boolean {
  return values.contactMethod !== "email";
}

async function submitDemoRequest(values: FormValues): Promise<void> {
  const res = await fetch("/api/demo-requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...values, phone: needsPhone(values) ? values.phone : undefined }),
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

  if (needsPhone(values) && !values.phone.trim()) errors.phone = t.errors.phone;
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
  const formRef = useRef<HTMLFormElement>(null);

  function updateField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(values, t);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      // After React has marked the fields that are wrong.
      window.requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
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
      <div role="status" className="self-start rounded-[24px] bg-white p-8 sm:p-10">
        <Check className="h-8 w-8 text-violet-strong" aria-hidden />
        <h3 className="font-display mt-4 text-2xl text-charcoal">{t.successTitle}</h3>
        <p className="mt-2 text-charcoal-soft">{t.successBody}</p>
      </div>
    );
  }

  function textField(
    key: "name" | "clinic" | "email" | "phone",
    label: string,
    type: string,
    autoComplete: string,
  ) {
    const id = `${formId}-${key}`;
    return (
      <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-charcoal">
          {label}
        </label>
        <input
          id={id}
          type={type}
          autoComplete={autoComplete}
          required
          value={values[key]}
          onChange={(event) => updateField(key, event.target.value)}
          aria-invalid={Boolean(errors[key])}
          aria-describedby={errors[key] ? `${id}-error` : undefined}
          className={inputClasses(Boolean(errors[key]))}
        />
        <FieldError id={`${id}-error`} message={errors[key]} />
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[24px] bg-white p-6 sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {textField("name", t.nameLabel, "text", "name")}
        {textField("clinic", t.clinicLabel, "text", "organization")}
        <div className="sm:col-span-2">{textField("email", t.emailLabel, "email", "email")}</div>
      </div>

      <fieldset className="mt-5">
        <legend className="mb-1 text-sm font-medium text-charcoal">{t.contactMethodLegend}</legend>
        <div className="flex flex-wrap gap-x-6">
          {t.contactMethods.map((option) => (
            <label key={option.value} className="flex items-center gap-2 py-2 text-sm text-charcoal">
              <input
                type="radio"
                name={`${formId}-contact-method`}
                value={option.value}
                checked={values.contactMethod === option.value}
                onChange={() => updateField("contactMethod", option.value)}
                className="h-4 w-4 accent-violet-strong"
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      {needsPhone(values) && (
        <div className="mt-3">{textField("phone", t.phoneLabel, "tel", "tel")}</div>
      )}

      <div className="mt-5">
        <label
          htmlFor={`${formId}-objective`}
          className="mb-1.5 block text-sm font-medium text-charcoal"
        >
          {t.objectiveLabel} <span className="font-normal text-charcoal-soft">({t.optional})</span>
        </label>
        <textarea
          id={`${formId}-objective`}
          rows={3}
          maxLength={2000}
          value={values.objective}
          onChange={(event) => updateField("objective", event.target.value)}
          className={inputClasses(false)}
        />
      </div>

      <div className="mt-5">
        <label className="flex items-start gap-3 text-sm text-charcoal-soft">
          <input
            type="checkbox"
            required
            checked={values.consent}
            onChange={(event) => updateField("consent", event.target.checked)}
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? `${formId}-consent-error` : undefined}
            className="mt-0.5 h-4 w-4 shrink-0 accent-violet-strong"
          />
          <span>
            {t.consentPrefix}{" "}
            <a
              href={`${prefix}/privacidad`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-violet-deep underline underline-offset-4 hover:text-charcoal"
            >
              {t.privacyPolicy}
            </a>{" "}
            {t.consentSuffix}
          </span>
        </label>
        <FieldError id={`${formId}-consent-error`} message={errors.consent} />
      </div>

      {status === "error" && (
        <p role="alert" className="mt-5 text-sm font-medium text-danger">
          {t.submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className={`mt-6 w-full disabled:cursor-not-allowed disabled:opacity-70 ${buttonClasses("primary", "lg")}`}
      >
        {status === "submitting" && (
          <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
        )}
        {status === "submitting" ? t.submitting : t.submit}
      </button>
    </form>
  );
}

function inputClasses(hasError: boolean) {
  return `w-full rounded-xl border bg-white px-3.5 py-2.5 text-base text-charcoal sm:text-sm ${
    hasError ? "border-danger" : "border-charcoal/45"
  }`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-danger" role="alert">
      {message}
    </p>
  );
}
