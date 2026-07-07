import ChatWidget from "@/components/ChatWidget";
import TryDemoButton from "@/components/TryDemoButton";

const steps = [
  {
    title: "Visitor asks a question",
    description:
      "A patient lands on your website and asks about a treatment, pricing, or opening hours in the chat widget.",
  },
  {
    title: "AI answers and qualifies",
    description:
      "The assistant answers using your clinic's FAQs and hours, then naturally asks for name, phone, and service.",
  },
  {
    title: "Lead lands in your dashboard",
    description:
      "Contact details are saved automatically as a lead, ready for your team to follow up and book the appointment.",
  },
];

const features = [
  {
    title: "Always-on front desk",
    description:
      "Answers common questions and captures contact details 24/7, even outside opening hours.",
  },
  {
    title: "No missed leads",
    description:
      "Every conversation is saved and linked to a lead record automatically — nothing depends on someone checking an inbox.",
  },
  {
    title: "Built for clinics",
    description:
      "Understands services, working hours, and appointment requests out of the box.",
  },
  {
    title: "Simple admin view",
    description:
      "Track lead status and appointments from a lightweight dashboard, no extra tools to learn.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      <a
        href="/admin/login"
        className="fixed right-6 top-6 z-10 rounded-xl border bg-white/80 px-4 py-2 text-sm font-medium text-gray-900 shadow-sm backdrop-blur transition hover:bg-white"
      >
        Admin login
      </a>

      <section className="mx-auto flex min-h-screen max-w-5xl flex-col items-start justify-center px-6">
        <p className="mb-4 rounded-full bg-gray-100 px-4 py-2 text-sm text-gray-700">
          AI Receptionist MVP
        </p>

        <h1 className="max-w-3xl text-5xl font-bold tracking-tight text-gray-950">
          Capture more clinic leads with an AI assistant.
        </h1>

        <p className="mt-6 max-w-2xl text-lg text-gray-600">
          A simple website assistant that answers questions, collects contact
          details, and stores leads automatically.
        </p>

        <div className="mt-8 flex gap-4">
          <TryDemoButton className="rounded-xl bg-black px-6 py-3 text-sm font-medium text-white transition hover:bg-gray-800">
            Try demo
          </TryDemoButton>

          <a
            href="mailto:hello@example.com"
            className="rounded-xl border px-6 py-3 text-sm font-medium text-gray-900 transition hover:bg-gray-50"
          >
            Contact
          </a>
        </div>
      </section>

      <section className="border-t bg-gray-50 px-6 py-24">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            How it works
          </h2>

          <div className="mt-8 grid gap-8 sm:grid-cols-3">
            {steps.map((step, index) => (
              <div key={step.title}>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-sm font-semibold text-white">
                  {index + 1}
                </div>
                <h3 className="mt-4 text-lg font-semibold text-gray-950">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-gray-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t px-6 py-24">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Why clinics use it
          </h2>

          <div className="mt-8 grid gap-8 sm:grid-cols-2">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-2xl border p-6">
                <h3 className="text-lg font-semibold text-gray-950">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t bg-gray-50 px-6 py-24">
        <div className="mx-auto flex max-w-5xl flex-col items-start gap-6">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-gray-950">
            Ready to stop missing leads?
          </h2>
          <p className="max-w-xl text-gray-600">
            Try the assistant in the chat widget on this page, or reach out
            and we&apos;ll set it up for your clinic.
          </p>
          <div className="flex gap-4">
            <TryDemoButton className="rounded-xl bg-black px-6 py-3 text-sm font-medium text-white transition hover:bg-gray-800">
              Try demo
            </TryDemoButton>
            <a
              href="mailto:hello@example.com"
              className="rounded-xl border bg-white px-6 py-3 text-sm font-medium text-gray-900 transition hover:bg-gray-100"
            >
              Contact
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t px-6 py-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between">
          <p>AI Receptionist MVP</p>
          <a href="mailto:hello@example.com" className="hover:text-gray-900">
            hello@example.com
          </a>
        </div>
      </footer>

      <ChatWidget />
    </main>
  );
}
