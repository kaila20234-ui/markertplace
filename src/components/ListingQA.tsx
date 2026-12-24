"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Question = {
  id: string;
  questionText: string;
  answerText: string | null;
  askedBy: { name: string };
};

export default function ListingQA({ listingId, isOwner }: { listingId: string; isOwner: boolean }) {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [draft, setDraft] = useState("");
  const [answering, setAnswering] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/listings/${listingId}/questions`)
      .then((res) => res.json())
      .then(setQuestions);
  }, [listingId]);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setLoading(true);
    const res = await fetch(`/api/listings/${listingId}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionText: draft })
    });
    setLoading(false);
    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    if (res.ok) {
      const q = await res.json();
      setQuestions((prev) => [q, ...prev]);
      setDraft("");
    }
  }

  async function handleAnswer(questionId: string) {
    if (!answerDraft.trim()) return;
    const res = await fetch(`/api/questions/${questionId}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answerText: answerDraft })
    });
    if (res.ok) {
      const updated = await res.json();
      setQuestions((prev) => prev.map((q) => (q.id === questionId ? { ...q, answerText: updated.answerText } : q)));
      setAnswering(null);
      setAnswerDraft("");
    }
  }

  return (
    <div className="mt-10">
      <h2 className="font-display text-lg text-ink-900 mb-4">Questions &amp; answers</h2>

      {!isOwner && (
        <form onSubmit={handleAsk} className="flex gap-2 mb-4">
          <input
            className="input"
            placeholder="Ask the seller a question"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={500}
          />
          <button type="submit" disabled={loading} className="btn-ghost btn-sm shrink-0">
            Ask
          </button>
        </form>
      )}

      <div className="space-y-3">
        {questions.map((q) => (
          <div key={q.id} className="card p-3.5">
            <p className="text-sm text-ink-800">
              <span className="text-ink-400">Q:</span> {q.questionText}
            </p>
            <p className="text-xs text-ink-400 mt-0.5">— {q.askedBy.name}</p>

            {q.answerText ? (
              <p className="text-sm text-ink-700 mt-2">
                <span className="text-brass-600">A:</span> {q.answerText}
              </p>
            ) : isOwner ? (
              answering === q.id ? (
                <div className="flex gap-2 mt-2">
                  <input
                    className="input"
                    placeholder="Your answer"
                    value={answerDraft}
                    onChange={(e) => setAnswerDraft(e.target.value)}
                  />
                  <button onClick={() => handleAnswer(q.id)} className="btn-primary btn-sm shrink-0">
                    Post
                  </button>
                </div>
              ) : (
                <button onClick={() => setAnswering(q.id)} className="text-xs text-brass-600 mt-2 underline">
                  Answer this
                </button>
              )
            ) : (
              <p className="text-xs text-ink-400 mt-2">Not answered yet</p>
            )}
          </div>
        ))}
        {questions.length === 0 && <p className="text-sm text-ink-400">No questions yet — be the first to ask.</p>}
      </div>
    </div>
  );
}
