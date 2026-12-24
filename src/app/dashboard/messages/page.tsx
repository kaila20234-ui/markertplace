"use client";

import { Suspense, useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Pusher from "pusher-js";

type Conversation = {
  id: string;
  buyer: { id: string; name: string };
  seller: { id: string; name: string };
  messages: { body: string; createdAt: string }[];
};

type Message = {
  id: string;
  body: string;
  createdAt: string;
  sender: { id: string; name: string };
};

function MessagesView() {
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(searchParams.get("conversation"));
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/conversations")
      .then((res) => res.json())
      .then((data) => {
        if (!Array.isArray(data)) {
          setConversations([]);
          return;
        }
        setConversations(data);
        if (!activeId && data[0]) setActiveId(data[0].id);
      })
      .catch(() => setConversations([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeId) return;
    fetch(`/api/conversations/${activeId}/messages`)
      .then((res) => res.json())
      .then((data) => setMessages(Array.isArray(data) ? data : []))
      .catch(() => setMessages([]));

    if (!process.env.NEXT_PUBLIC_PUSHER_KEY) return; // no live updates until Pusher keys are configured

    const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "mt1",
      authEndpoint: "/api/pusher/auth"
    });
    const channel = pusher.subscribe(`private-conversation-${activeId}`);
    channel.bind("new-message", (message: Message) => {
      setMessages((prev) => [...prev, message]);
    });

    return () => {
      pusher.unsubscribe(`private-conversation-${activeId}`);
      pusher.disconnect();
    };
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !activeId) return;
    const body = draft;
    setDraft("");
    const res = await fetch(`/api/conversations/${activeId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body })
    });
    // If Pusher isn't configured, fall back to appending locally so the sender still sees it.
    if (res.ok && !process.env.NEXT_PUBLIC_PUSHER_KEY) {
      const message = await res.json();
      setMessages((prev) => [...prev, message]);
    }
  }

  return (
    <div className="grid md:grid-cols-[280px_1fr] gap-6 h-[70vh]">
      <div className="card overflow-y-auto">
        {conversations.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveId(c.id)}
            className={`w-full text-left px-4 py-3 border-b border-ink-50 hover:bg-ink-50 ${
              activeId === c.id ? "bg-ink-50" : ""
            }`}
          >
            <p className="text-sm text-ink-800">{c.buyer.name} ↔ {c.seller.name}</p>
            <p className="text-xs text-ink-400 truncate mt-0.5">{c.messages[0]?.body ?? "No messages yet"}</p>
          </button>
        ))}
        {conversations.length === 0 && (
          <p className="text-sm text-ink-400 p-4">No conversations yet. Message a seller from a product page.</p>
        )}
      </div>

      <div className="card flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m) => (
            <div key={m.id} className="max-w-[75%] w-fit">
              <div className="bg-ink-50 rounded-2xl px-3.5 py-2">
                <p className="text-sm text-ink-800">{m.body}</p>
              </div>
              <p className="text-[10px] text-ink-300 mt-1 px-1">{m.sender.name}</p>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {activeId && (
          <form onSubmit={handleSend} className="border-t border-ink-100 p-3 flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type a message"
              className="input"
            />
            <button type="submit" className="btn-accent btn-sm">
              Send
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <MessagesView />
    </Suspense>
  );
}
