"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type Faq = {
  id: string;
  question: string;
  answer: string;
};

type FaqManagerProps = {
  businessId: string;
  faqs: Faq[];
};

export default function FaqManager({ businessId, faqs }: FaqManagerProps) {
  const router = useRouter();
  const t = useDictionary();

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editQuestion, setEditQuestion] = useState("");
  const [editAnswer, setEditAnswer] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  async function addFaq(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!question.trim() || !answer.trim()) return;

    setLoading(true);

    try {
      const res = await fetch(`/api/business/${businessId}/faqs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: question.trim(),
          answer: answer.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Create FAQ failed:", data);
        throw new Error(data.error || "Could not create FAQ");
      }

      setQuestion("");
      setAnswer("");
      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.faqs.createError);
    } finally {
      setLoading(false);
    }
  }

  function startEdit(faq: Faq) {
    setEditingFaqId(faq.id);
    setEditQuestion(faq.question);
    setEditAnswer(faq.answer);
  }

  function cancelEdit() {
    setEditingFaqId(null);
    setEditQuestion("");
    setEditAnswer("");
  }

  async function saveEdit(faqId: string) {
    if (!editQuestion.trim() || !editAnswer.trim()) return;

    setEditLoading(true);

    try {
      const res = await fetch(`/api/faqs/${faqId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: editQuestion.trim(),
          answer: editAnswer.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Update FAQ failed:", data);
        throw new Error(data.error || "Could not update FAQ");
      }

      cancelEdit();
      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.faqs.updateError);
    } finally {
      setEditLoading(false);
    }
  }

  async function deleteFaq(faqId: string) {
    const confirmed = confirm(t.faqs.confirmDelete);

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/faqs/${faqId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Delete FAQ failed:", data);
        throw new Error(data.error || "Could not delete FAQ");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.faqs.deleteError);
    }
  }

  return (
    <section className="mt-8 max-w-3xl rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="text-xl font-bold">{t.faqs.heading}</h2>

      <form onSubmit={addFaq} className="mt-5 grid gap-3">
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={t.faqs.questionPlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <textarea
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder={t.faqs.answerPlaceholder}
          rows={3}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <button
          type="submit"
          disabled={loading || !question.trim() || !answer.trim()}
          className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          {loading ? t.common.adding : t.faqs.addFaq}
        </button>
      </form>

      <div className="mt-6 space-y-3">
        {faqs.map((faq) => {
          const isEditing = editingFaqId === faq.id;

          return (
            <div
              key={faq.id}
              className="rounded-xl border border-gray-200 bg-gray-50 p-4"
            >
              {isEditing ? (
                <div className="grid gap-3">
                  <input
                    value={editQuestion}
                    onChange={(event) => setEditQuestion(event.target.value)}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black"
                  />

                  <textarea
                    value={editAnswer}
                    onChange={(event) => setEditAnswer(event.target.value)}
                    rows={3}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black"
                  />

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => saveEdit(faq.id)}
                      disabled={
                        editLoading ||
                        !editQuestion.trim() ||
                        !editAnswer.trim()
                      }
                      className="rounded-lg bg-black px-3 py-1 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
                    >
                      {editLoading ? t.common.saving : t.common.save}
                    </button>

                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
                    >
                      {t.common.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{faq.question}</p>
                    <p className="mt-2 text-sm text-gray-700">{faq.answer}</p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(faq)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
                    >
                      {t.common.edit}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteFaq(faq.id)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
                    >
                      {t.common.delete}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {!faqs.length && <p className="text-sm text-gray-500">{t.faqs.empty}</p>}
      </div>
    </section>
  );
}