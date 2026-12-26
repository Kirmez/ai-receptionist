import {
  CalendarCheck,
  Clock,
  Languages,
  LayoutDashboard,
  MessageSquareText,
  UserRound,
} from "lucide-react";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";
import DashboardPreview from "./DashboardPreview";
import type { SiteLocale } from "@/lib/i18n/site";

const ICONS = [Clock, CalendarCheck, MessageSquareText, UserRound, LayoutDashboard, Languages];

const copy = {
  es: {
    title: "Todo en un mismo panel, con tu equipo al mando",
    features: [
      {
        title: "WhatsApp e Instagram, 24/7",
        text: "Contesta a cualquier hora, también con la clínica cerrada.",
      },
      {
        title: "Reservas en Google Calendar",
        text: "Respeta tu horario y tus citas, y crea la reserva cuando el paciente confirma.",
      },
      {
        title: "Datos sin formularios",
        text: "Recoge los datos del paciente mientras conversa con él.",
      },
      {
        title: "Paso a tu equipo",
        text: "Si no sabe responder o el paciente pide una persona, marca la conversación para tu equipo.",
      },
      {
        title: "Conversaciones y contactos",
        text: "Tu equipo ve cada chat, contacto y cita, y puede tomar el control cuando quiera.",
      },
      {
        title: "En el idioma del paciente",
        text: "Responde en el idioma en el que le escriben.",
      },
    ],
  },
  en: {
    title: "Everything in one dashboard, with your team in charge",
    features: [
      {
        title: "WhatsApp and Instagram, 24/7",
        text: "Replies at any hour, even when the clinic is closed.",
      },
      {
        title: "Google Calendar bookings",
        text: "Respects your hours and appointments, and books once the patient confirms.",
      },
      {
        title: "Details without forms",
        text: "Collects the patient's details as they chat.",
      },
      {
        title: "Handover to your team",
        text: "If it can't answer or the patient asks for a person, it flags the conversation for your team.",
      },
      {
        title: "Conversations and contacts",
        text: "Your team sees every chat, contact and appointment, and can take over at any time.",
      },
      {
        title: "In the patient's language",
        text: "Replies in the language the patient writes in.",
      },
    ],
  },
};

export default function FeaturesSection({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];

  return (
    <section id="funciones" className="py-14 sm:py-20">
      <Container>
        <SectionHeading title={t.title} />
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-14">
          <DashboardPreview locale={locale} />
          <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-1 lg:gap-y-5">
            {t.features.map((feature, index) => {
              const Icon = ICONS[index];
              return (
                <li key={feature.title} className="flex gap-3.5">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-violet-strong" aria-hidden />
                  <div>
                    <h3 className="font-semibold text-charcoal">{feature.title}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-charcoal-soft">
                      {feature.text}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </Container>
    </section>
  );
}
