import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import { LivePulseDot } from "./ui/AiMark";
import LiveConversationPlayer from "./LiveConversationPlayer";

export default function LiveDemoSection() {
  return (
    <section id="producto" className="scroll-mt-20 bg-ivory-soft py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Conversación real"
          title="Así responde la recepcionista con IA a un paciente"
          description="Un ejemplo de conversación, de principio a fin: pregunta, disponibilidad, reserva y aviso al equipo cuando hace falta."
        />

        <Reveal delayMs={100} className="mx-auto mt-14 max-w-xl">
          <div className="ai-gradient-border rounded-[34px] p-[1.5px] shadow-[0_40px_80px_-30px_rgba(34,29,26,0.35)]">
            <div className="rounded-[33px] bg-white/70 p-3 backdrop-blur">
              <div className="overflow-hidden rounded-[24px] bg-ivory-soft">
                <div className="flex items-center justify-between bg-charcoal px-5 py-3.5 text-ivory">
                  <div>
                    <p className="text-sm font-semibold">Chat de la clínica</p>
                    <p className="text-[11px] text-ivory/60">
                      Conversación de ejemplo en español
                    </p>
                  </div>
                  <LivePulseDot />
                </div>

                <div className="min-h-[26rem] px-4 py-5">
                  <LiveConversationPlayer />
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        <p className="mx-auto mt-6 max-w-md text-center text-xs text-charcoal-soft">
          Conversación de demostración con fines ilustrativos. Las respuestas
          reales se adaptan a los servicios, precios y horarios de cada
          clínica.
        </p>
      </Container>
    </section>
  );
}
