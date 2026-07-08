import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import Button from "./ui/Button";

const plans = [
  {
    name: "Piloto fundador",
    tag: "Plazas limitadas",
    price: "Desde 149 €/mes",
    setup: "Configuración desde 250 €",
    note: "Piloto de 30 días · sin permanencia",
    features: [
      "Personalización inicial",
      "FAQs de tu clínica",
      "Branding propio",
      "Configuración de reservas",
      "Soporte incluido",
    ],
    highlighted: true,
  },
  {
    name: "Clínica",
    tag: null,
    price: "Precio a medida",
    setup: "Según volumen de conversaciones",
    note: "Para una clínica en funcionamiento continuo",
    features: [
      "Recepcionista con IA",
      "Captación de leads",
      "Reserva de citas",
      "Integración con calendario",
      "Panel de administración",
      "Soporte",
    ],
    highlighted: false,
  },
  {
    name: "Clínica Pro",
    tag: null,
    price: "Presupuesto a medida",
    setup: "Para grupos y varias ubicaciones",
    note: "Configuración avanzada",
    features: [
      "Varias ubicaciones",
      "Configuración avanzada",
      "Soporte prioritario",
      "Flujos de trabajo personalizados",
    ],
    highlighted: false,
  },
];

export default function PricingSection() {
  return (
    <section id="precios" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Precios"
          title="Un plan pensado para empezar, sin ataduras"
          description="Solicita una demo para recibir una propuesta adaptada a tu clínica."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {plans.map((plan, index) => (
            <Reveal
              key={plan.name}
              delayMs={index * 80}
              className={`flex flex-col rounded-[28px] p-8 ${
                plan.highlighted
                  ? "border border-charcoal bg-charcoal text-ivory shadow-[0_30px_60px_-25px_rgba(34,29,26,0.5)]"
                  : "border border-charcoal/10 bg-white/70"
              }`}
            >
              {plan.tag && (
                <span className="mb-4 inline-flex w-fit items-center rounded-full bg-rose px-3 py-1 text-xs font-semibold text-white">
                  {plan.tag}
                </span>
              )}

              <h3
                className={`font-display text-2xl ${plan.highlighted ? "text-ivory" : "text-charcoal"}`}
              >
                {plan.name}
              </h3>

              <p
                className={`mt-3 text-2xl font-semibold ${plan.highlighted ? "text-ivory" : "text-charcoal"}`}
              >
                {plan.price}
              </p>
              <p
                className={`mt-1 text-sm ${plan.highlighted ? "text-ivory/70" : "text-charcoal-soft"}`}
              >
                {plan.setup}
              </p>
              <p
                className={`mt-0.5 text-xs ${plan.highlighted ? "text-ivory/60" : "text-charcoal-soft"}`}
              >
                {plan.note}
              </p>

              <ul className="mt-6 flex flex-1 flex-col gap-2.5">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className={`flex items-start gap-2 text-sm ${plan.highlighted ? "text-ivory/85" : "text-charcoal-soft"}`}
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      className={`mt-0.5 h-4 w-4 shrink-0 ${plan.highlighted ? "text-champagne" : "text-rose"}`}
                      aria-hidden
                    >
                      <path
                        d="M4 10.5l3.5 3.5L16 5.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                href="#demo"
                size="md"
                variant={plan.highlighted ? "secondary" : "primary"}
                className={`mt-8 w-full ${plan.highlighted ? "!bg-ivory !text-charcoal hover:!bg-white" : ""}`}
              >
                Solicitar demo
              </Button>
            </Reveal>
          ))}
        </div>

        <p className="mx-auto mt-8 max-w-xl text-center text-xs text-charcoal-soft">
          Los precios finales dependen del volumen de conversaciones, número
          de centros e integraciones necesarias.
        </p>
      </Container>
    </section>
  );
}
