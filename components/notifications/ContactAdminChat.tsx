"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { useRouter } from "next/navigation";

interface SupportMessage {
  id: string;
  senderRole: "customer" | "admin";
  senderName: string;
  text: string;
  createdAt: string;
}

interface SupportResponse {
  messages: SupportMessage[];
}

export default function ContactAdminChat() {
  const router = useRouter();

  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const knownIdsRef = useRef(new Set<string>());
  const initializedRef = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const shouldScrollRef = useRef(true);
  const stoppedForAuthRef = useRef(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inFlight = false;
    let stoppedForAuth = false;
    let retryDelay = 5_000;

    function schedule() {
      clearTimeout(timer);

      if (!active || stoppedForAuth) return;

      const delay = document.hidden ? Math.max(retryDelay, 30_000) : retryDelay;

      timer = setTimeout(() => {
        void loadMessages();
      }, delay);
    }

    async function loadMessages() {
      if (!active || inFlight || stoppedForAuth) return;

      inFlight = true;

      try {
        const response = await fetch("/api/support/messages", {
          cache: "no-store",
          credentials: "same-origin",
        });

        if (response.status === 401) {
          if (active) {
            stoppedForAuth = true;
            setAuthenticated(false);
            setMessages([]);
          }

          return;
        }

        if (!response.ok) {
          throw new Error("دریافت پیام‌ها ناموفق بود.");
        }

        const data = (await response.json()) as SupportResponse;

        if (!active) return;

        const incoming = data.messages.filter(
          (message) => !knownIdsRef.current.has(message.id),
        );

        if (initializedRef.current && document.hidden) {
          const newAdminMessages = incoming.filter(
            (message) => message.senderRole === "admin",
          );

          if (
            newAdminMessages.length > 0 &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            const latest = newAdminMessages[newAdminMessages.length - 1];

            new Notification("پاسخ جدید از مدیریت", {
              body: latest.text,
              icon: "/icons/icon-192.png",
              tag: latest.id,
            });
          }
        }

        data.messages.forEach((message) => {
          knownIdsRef.current.add(message.id);
        });

        initializedRef.current = true;

        setAuthenticated(true);
        setMessages(data.messages);
        setError("");

        retryDelay = 5_000;
      } catch {
        if (active) {
          setError("ارتباط با مدیریت برقرار نشد.");
          retryDelay = Math.min(retryDelay * 2, 120_000);
        }
      } finally {
        inFlight = false;

        if (active) {
          setLoading(false);
          schedule();
        }
      }
    }

    function handleVisibilityChange() {
      clearTimeout(timer);

      if (!document.hidden) {
        stoppedForAuth = false;
        retryDelay = 5_000;
        void loadMessages();
        return;
      }

      schedule();
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    window.addEventListener("focus", handleVisibilityChange);

    void loadMessages();

    return () => {
      active = false;
      clearTimeout(timer);

      document.removeEventListener("visibilitychange", handleVisibilityChange);

      window.removeEventListener("focus", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const list = listRef.current;

    if (!list || !shouldScrollRef.current) return;

    list.scrollTop = list.scrollHeight;
  }, [messages]);

  function handleListScroll() {
    const list = listRef.current;

    if (!list) return;

    shouldScrollRef.current =
      list.scrollHeight - list.scrollTop - list.clientHeight < 100;
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = text.trim();

    if (!content || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch("/api/support/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: content }),
      });

      const data = await response.json();

      if (response.status === 401) {
        stoppedForAuthRef.current = true;
        setAuthenticated(false);
        setMessages([]);
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "ارسال پیام ناموفق بود.");
      }

      shouldScrollRef.current = true;

      knownIdsRef.current.add(data.message.id);

      setMessages((current) => [...current, data.message]);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ارسال پیام ناموفق بود.");
    } finally {
      setSending(false);
    }
  }

  if (authenticated === false) {
    return (
      <div id="support" className="flex h-full flex-col items-center justify-center gap-4 text-center text-white">
        <p className="text-sm text-white/60">
          برای ارسال پیام خصوصی به مدیریت باید وارد حساب خود شوید.
        </p>

        <button
          type="button"
          onClick={() => router.push("/profile")}
          className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-500"
        >
          ثبت‌نام کنید یا وارد شوید
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden text-white">
      <div className="shrink-0 border-b border-white/10 pb-3">
        <p className="mt-1 text-xs text-white/45">
          پیام‌های این بخش فقط برای شما و مدیریت قابل مشاهده هستند.
        </p>
      </div>

      <div
        ref={listRef}
        onScroll={handleListScroll}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain py-4"
      >
        {loading && messages.length === 0 && (
          <p className="text-center text-sm text-white/40">
            در حال دریافت پیام‌ها...
          </p>
        )}

        {!loading && messages.length === 0 && (
          <p className="py-8 text-center text-sm text-white/40">
            هنوز گفت‌وگویی ندارید. پیام خود را ارسال کنید.
          </p>
        )}

        {messages.map((message) => {
          const isMine = message.senderRole === "customer";

          return (
            <div
              key={message.id}
              className={`flex ${isMine ? "justify-start" : "justify-end"}`}
            >
              <article
                className={`
                  max-w-[85%] rounded-2xl px-4 py-3
                  ${
                    isMine
                      ? "rounded-tr-sm bg-blue-600/30 text-blue-50"
                      : "rounded-tl-sm bg-emerald-500/15 text-emerald-50"
                  }
                `}
              >
                {!isMine && (
                  <p className="mb-1 text-xs font-bold text-emerald-300">
                    مدیریت
                  </p>
                )}

                <p className="whitespace-pre-wrap wrap-break-word text-sm leading-6">
                  {message.text}
                </p>

                <time className="mt-2 block text-left text-[10px] text-white/40">
                  {new Date(message.createdAt).toLocaleTimeString("fa-IR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </article>
            </div>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="shrink-0 py-2 text-xs text-red-400">
          {error}
        </p>
      )}

      <form
        onSubmit={sendMessage}
        className="flex shrink-0 items-end gap-2 border-t border-white/10 pt-3"
      >
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={2000}
          rows={2}
          placeholder="پیام خود را برای مدیریت بنویسید..."
          className="min-h-11 flex-1 resize-none rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-white/35 focus:border-emerald-400/50"
        />

        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="h-11 shrink-0 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {sending ? "..." : "ارسال"}
        </button>
      </form>
    </div>
  );
}
