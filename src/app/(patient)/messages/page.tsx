"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Send, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/providers";
import { cn, formatDateTime } from "@/lib/utils";

interface MessageItem {
  id: string;
  senderRole: "PATIENT" | "ADMIN";
  content: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    role: string;
  };
}

export default function PatientMessagesPage() {
  const { toast } = useToast();
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadMessages = useCallback(async () => {
    try {
      const res = await fetch("/api/messages");
      if (!res.ok) return;
      const data = await res.json();
      setMessages(data.messages || []);
    } catch {
      // Ignore transient poll errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessages();
    const interval = setInterval(loadMessages, 6000);
    return () => clearInterval(interval);
  }, [loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Message failed to send", variant: "error" });
        return;
      }
      setContent("");
      setMessages((prev) => [...prev, data.message]);
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Clinic Messages</h1>
        <p className="flex items-center gap-1.5 text-sm text-slate-500">
          <ShieldCheck className="h-4 w-4 text-wellness-600" />
          Private messaging with Dr. Shahanaaz Ariff&apos;s clinic doctors &amp; care staff.
        </p>
      </div>

      <Card className="flex h-[calc(100vh-15rem)] min-h-[420px] flex-col overflow-hidden">
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full items-center justify-center text-center text-sm text-slate-500">
              No messages yet. Ask our clinic team anything about your plan or appointments!
            </div>
          ) : (
            messages.map((msg) => {
              const isSelf = msg.senderRole === "PATIENT";
              return (
                <div
                  key={msg.id}
                  className={cn("flex flex-col", isSelf ? "items-end" : "items-start")}
                >
                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-sm sm:max-w-[70%]",
                      isSelf
                        ? "bg-clinic-600 text-white"
                        : "border bg-slate-50 text-slate-800"
                    )}
                  >
                    {!isSelf && (
                      <p className="mb-1 text-[11px] font-semibold text-clinic-700">
                        {msg.sender.name} (Clinic Staff)
                      </p>
                    )}
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-slate-400">
                    {formatDateTime(msg.createdAt)}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2 border-t bg-slate-50 p-3">
          <Input
            placeholder="Write a message to your clinic team..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={sending}
          />
          <Button type="submit" disabled={sending || !content.trim()}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="hidden sm:inline">Send</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}
