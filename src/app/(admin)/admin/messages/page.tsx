"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, MessageSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/providers";
import { cn, formatDateTime } from "@/lib/utils";

interface ThreadSummary {
  patientId: string;
  name: string;
  email: string;
  unreadCount: number;
  lastMessage: {
    content: string;
    createdAt: string;
    senderRole: "PATIENT" | "ADMIN";
  } | null;
}

interface ThreadMessage {
  id: string;
  content: string;
  senderRole: "PATIENT" | "ADMIN";
  createdAt: string;
  sender: {
    id: string;
    name: string;
  };
}

function AdminInboxContent() {
  const searchParams = useSearchParams();
  const initialPatientId = searchParams.get("patientId");
  const { toast } = useToast();

  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialPatientId);
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [replyText, setReplyText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadInbox = useCallback(async (patientId: string | null) => {
    try {
      const url = patientId
        ? `/api/admin/messages?patientId=${encodeURIComponent(patientId)}`
        : "/api/admin/messages";
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      setThreads(data.threads || []);
      if (patientId) {
        setMessages(data.messages || []);
      } else if (!selectedId && data.threads?.length > 0) {
        setSelectedId(data.threads[0].patientId);
      }
    } catch {
      // Ignore transient poll failure
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    loadInbox(selectedId);
    const interval = setInterval(() => loadInbox(selectedId), 6000);
    return () => clearInterval(interval);
  }, [selectedId, loadInbox]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !replyText.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/admin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedId,
          content: replyText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Failed to send reply", variant: "error" });
        return;
      }
      setReplyText("");
      setMessages((prev) => [...prev, data.message]);
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setSending(false);
    }
  }

  const activeThread = threads.find((t) => t.patientId === selectedId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Patient Messages</h1>
        <p className="text-sm text-slate-500">
          Review patient inquiries and send clinical replies.
        </p>
      </div>

      <Card className="grid h-[calc(100vh-14.5rem)] min-h-[460px] overflow-hidden md:grid-cols-3">
        {/* Thread list */}
        <div
          className={cn(
            "flex flex-col border-r bg-slate-50/60",
            selectedId ? "hidden md:flex" : "flex"
          )}
        >
          <div className="border-b px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Patient Conversations ({threads.length})
          </div>
          <div className="flex-1 divide-y overflow-y-auto">
            {loading ? (
              <div className="p-4 text-sm text-slate-500">Loading threads...</div>
            ) : threads.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">No patients yet.</div>
            ) : (
              threads.map((thread) => (
                <button
                  key={thread.patientId}
                  type="button"
                  onClick={() => setSelectedId(thread.patientId)}
                  className={cn(
                    "flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-white",
                    selectedId === thread.patientId ? "bg-sky-50/90" : ""
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-slate-900">{thread.name}</span>
                    {thread.unreadCount > 0 && (
                      <Badge variant="success">{thread.unreadCount} new</Badge>
                    )}
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {thread.lastMessage
                      ? thread.lastMessage.content
                      : "No messages yet — start conversation"}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Active Conversation */}
        <div
          className={cn(
            "flex flex-col md:col-span-2",
            !selectedId ? "hidden md:flex" : "flex"
          )}
        >
          {activeThread ? (
            <>
              <div className="flex items-center gap-3 border-b px-4 py-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  onClick={() => setSelectedId(null)}
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                  <p className="font-semibold text-slate-900">{activeThread.name}</p>
                  <p className="text-xs text-slate-500">{activeThread.email}</p>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">
                    No messages in this thread yet.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isAdmin = msg.senderRole === "ADMIN";
                    return (
                      <div
                        key={msg.id}
                        className={cn("flex flex-col", isAdmin ? "items-end" : "items-start")}
                      >
                        <div
                          className={cn(
                            "max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-sm sm:max-w-[75%]",
                            isAdmin
                              ? "bg-clinic-600 text-white"
                              : "border bg-slate-50 text-slate-800"
                          )}
                        >
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                        <span className="mt-1 px-1 text-[10px] text-slate-400">
                          {isAdmin ? "Clinic" : activeThread.name} • {formatDateTime(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={handleReply} className="flex items-center gap-2 border-t bg-slate-50 p-3">
                <Input
                  placeholder={`Reply to ${activeThread.name}...`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  disabled={sending}
                />
                <Button type="submit" disabled={sending || !replyText.trim()}>
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Reply
                </Button>
              </form>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <MessageSquare className="h-8 w-8 text-slate-300" />
              Select a patient conversation to view and reply.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

export default function AdminMessagesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading inbox...</div>}>
      <AdminInboxContent />
    </Suspense>
  );
}
