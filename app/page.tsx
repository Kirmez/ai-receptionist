import ChatWidget from "@/components/ChatWidget";

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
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
          <a
            href="#"
            className="rounded-xl bg-black px-6 py-3 text-sm font-medium text-white"
          >
            Try demo
          </a>

          <a
            href="mailto:hello@example.com"
            className="rounded-xl border px-6 py-3 text-sm font-medium text-gray-900"
          >
            Contact
          </a>
        </div>
      </section>

      <ChatWidget />
    </main>
  );
}