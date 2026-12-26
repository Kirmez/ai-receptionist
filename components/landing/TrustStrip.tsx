import { CalendarDays } from "lucide-react";
import ChannelIcon from "@/components/ChannelIcon";
import Container from "./ui/Container";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: { label: "Canales e integraciones", inUse: "Ya en uso en" },
  en: { label: "Channels and integrations", inUse: "Already in use at" },
};

export default function TrustStrip({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];

  return (
    <section aria-label={t.label} className="border-y border-charcoal/10 bg-white">
      <Container className="flex flex-col gap-4 py-5 text-sm font-medium text-charcoal md:flex-row md:items-center md:justify-between">
        <ul className="flex flex-wrap gap-x-6 gap-y-3">
          {(["whatsapp", "instagram"] as const).map((channel) => (
            <li key={channel} className="flex items-center gap-2">
              <span aria-hidden>
                <ChannelIcon channel={channel} label="" className="h-5 w-5" />
              </span>
              {channel === "whatsapp" ? "WhatsApp" : "Instagram"}
            </li>
          ))}
          <li className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-violet-strong" aria-hidden />
            Google Calendar
          </li>
        </ul>
        <p className="text-charcoal-soft">
          {t.inUse}{" "}
          <span lang="es" className="font-semibold text-charcoal">
            Clínica Doctora Karina
          </span>
        </p>
      </Container>
    </section>
  );
}
