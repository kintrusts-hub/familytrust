"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Message = { role: "user" | "assistant"; content: string };

const GREETING: Message = {
  role: "assistant",
  content:
    "Hi, I'm Kira! I can answer general questions about wills, trusts, and how KinTrusts works. What can I help with?",
};

// Kira is public-tier only for now (see conversation with the founder on the
// MVP scope) — kept off any signed-in area so it's never confused with
// account-specific guidance inside the wizard/dashboard/admin.
const HIDDEN_PATH_PREFIXES = ["/wizard", "/dashboard", "/admin", "/settings", "/sign-in", "/sign-up"];

// Simple illustrated avatar (not a photo) — avoids likeness/rights questions
// and reuses the site's existing accent tokens so it re-colors with theme.
function KiraAvatar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="var(--color-accent)" />
      <path
        d="M20 8c-6 0-9 4.5-9 9.5 0 2.2.7 4 1.6 5.4-.3 2-1.3 3.6-2.9 4.8 2.4 1.6 5.6 2.3 8.3 1.9v-3.1c-2.6-.6-4.4-1.7-5.4-2.7 1.1.4 2.4.6 3.9.6 6.2 0 10.5-4 10.5-9.4C27 12.2 24.3 8 20 8z"
        fill="var(--color-accent-contrast)"
        opacity="0.92"
      />
      <circle cx="17" cy="19" r="1.3" fill="var(--color-accent)" />
      <circle cx="23" cy="19" r="1.3" fill="var(--color-accent)" />
    </svg>
  );
}

export function KiraChat() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let id = window.sessionStorage.getItem("kira_session_id");
    if (!id) {
      id = crypto.randomUUID();
      window.sessionStorage.setItem("kira_session_id", id);
    }
    sessionIdRef.current = id;
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  if (HIDDEN_PATH_PREFIXES.some((prefix) => pathname?.startsWith(prefix))) {
    return null;
  }

  function startNewChat() {
    const id = crypto.randomUUID();
    sessionIdRef.current = id;
    if (typeof window !== "undefined") window.sessionStorage.setItem("kira_session_id", id);
    setMessages([GREETING]);
    setError(null);
    setInput("");
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const nextMessages = [...messages, { role: "user" as const, content: text }];
    setMessages(nextMessages);
    setInput("");
    setSending(true);
    setError(null);

    try {
      const res = await fetch("/api/kira/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sessionIdRef.current, messages: nextMessages }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error ?? "Something went wrong.");
      }
      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setError(
        err instanceof Error && err.message !== "Something went wrong."
          ? err.message
          : "Kira couldn't respond just now — try again, or reach us at support@kintrusts.com."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {open && (
        <div className="module-panel flex h-[28rem] w-[22rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden">
          <div
            className="flex items-center gap-3 p-4"
            style={{ borderBottom: "1px solid var(--color-border)" }}
          >
            <KiraAvatar className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <p className="brand-heading font-semibold">Kira</p>
              <p className="text-muted truncate text-xs">
                General info, not legal advice · KinTrusts assistant
              </p>
            </div>
            <button
              type="button"
              onClick={startNewChat}
              className="text-muted ml-auto text-xs whitespace-nowrap hover:underline"
            >
              New chat
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="text-muted text-lg leading-none hover:opacity-70"
            >
              ×
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className="max-w-[85%] rounded-lg px-3 py-2 text-sm"
                style={
                  m.role === "user"
                    ? {
                        marginLeft: "auto",
                        background: "var(--color-accent)",
                        color: "var(--color-accent-contrast)",
                      }
                    : { background: "var(--color-background)", color: "var(--color-foreground)" }
                }
              >
                {m.content}
              </div>
            ))}
            {sending && <p className="text-muted text-xs">Kira is typing…</p>}
            {error && <p className="text-xs" style={{ color: "#b3261e" }}>{error}</p>}
          </div>

          <form
            onSubmit={sendMessage}
            className="flex gap-2 p-3"
            style={{ borderTop: "1px solid var(--color-border)" }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about wills, trusts, pricing…"
              className="field-input flex-1 text-sm"
              maxLength={2000}
              disabled={sending}
            />
            <button type="submit" className="btn-primary text-sm" disabled={sending || !input.trim()}>
              Send
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close Kira chat" : "Chat with Kira"}
        className="module-panel flex h-14 w-14 items-center justify-center rounded-full p-0"
      >
        <KiraAvatar className="h-9 w-9" />
      </button>
    </div>
  );
}
