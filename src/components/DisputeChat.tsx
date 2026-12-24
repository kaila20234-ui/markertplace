"use client";

import { useEffect, useRef, useState } from "react";
import Pusher from "pusher-js";

type Message = {
  id: string;
  body: string;
  createdAt: string;
  senderRole: string;
  sender: { name: string };
};

export default function DisputeChat({ orderId }: { orderId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/orders/${orderId}/dispute-chat`)
      .then((res) => res.json())
      .then((data) => {
        setMessages(Array.isArray(data) ? data : []);
        setLoading(false);
      });

    if (!process.env.NEXT_PUBLIC_PUSHER_KEY) return;

    const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "mt1",
      authEndpoint: "/api/pusher/auth"
    });
    const channel = pusher.subscribe(`private-dispute-${orderId}`);
    channel.bind("new-message", (message: Message) => {
      setMessages((prev) => [...prev, message]);
    });

    return () => {
      pusher.unsubscribe(`private-dispute-${orderId}`);
      pusher.disconnect();
    };
  }, [orderId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    const body = draft;
    setDraft("");
    const res = await fetch(`/api/orders/${orderId}/dispute-chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body })
    });
    if (res.ok && !process.env.NEXT_PUBLIC_PUSHER_KEY) {
      const message = await res.json();
      setMessages((prev) => [...prev, message]);
    }
  }

  const roleColor: Record<string, string> = {
    admin: "text-brass-700",
    buyer: "text-ink-700",
    seller: "text-ink-500"
  };

  return (
    <div className="card flex flex-col h-96">
      <div className="px-4 py-3 border-b border-ink-100">
        <p className="text-sm font-medium text-ink-900">Dispute mediation</p>
        <p className="text-xs text-ink-400">Buyer, seller, and an admin can all see this thread.</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading && <p className="text-sm text-ink-400">Loading…</p>}
        {messages.map((m) => (
          <div key={m.id} className="max-w-[85%] w-fit">
            <div className="bg-ink-50 rounded-2xl px-3.5 py-2">
              <p className="text-sm text-ink-800">{m.body}</p>
            </div>
            <p className={`text-[10px] mt-1 px-1 ${roleColor[m.senderRole] ?? "text-ink-300"}`}>
              {m.sender.name} · {m.senderRole}
            </p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={handleSend} className="border-t border-ink-100 p-3 flex gap-2">
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type a message" className="input" />
        <button type="submit" className="btn-accent btn-sm">
          Send
        </button>
      </form>
    </div>
  );
}
