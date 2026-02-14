"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function GuestChatPage({ params }: { params: { leaseId: string } }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leaseId: params.leaseId, message })
    });
    const json = await res.json();
    if (res.ok) {
      setMessages((prev) => [...prev, { role: "guest", content: message }, { role: "assistant", content: json.reply }]);
      setMessage("");
    }
  }

  return (
    <div className="mx-auto max-w-2xl p-4">
      <div className="mb-4 rounded border border-border bg-white p-4">
        <h1 className="mb-3 text-lg font-bold">Guest AI Portal</h1>
        <div className="space-y-2">
          {messages.map((m, idx) => <p key={idx} className="text-sm"><strong>{m.role}:</strong> {m.content}</p>)}
        </div>
      </div>
      <form onSubmit={send} className="flex gap-2">
        <Input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe issue or ask property question" required />
        <Button type="submit">Send</Button>
      </form>
    </div>
  );
}
