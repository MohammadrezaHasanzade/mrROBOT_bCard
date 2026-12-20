"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

interface Conversation {
  userId: string;
  name: string;
  phone: string | null;
  latestMessage: string;
  latestMessageAt: string;
  latestSenderRole: "customer" | "admin";
  unreadCount: number;
}

interface SupportMessage {
  id: string;
  senderRole: "customer" | "admin";
  senderName: string;
  text: string;
  createdAt: string;
}

interface ConversationResponse {
  customer: {
    id: string;
    name: string;
    phone: string;
  };
  messages: SupportMessage[];
}

function formatTime(value: string) {
  return new Date(value).toLocaleString("fa-IR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminSupportInbox() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [text, setText] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesRef = useRef<HTMLDivElement>(null);
  const shouldScrollRef = useRef(true);

  const loadConversations = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/support/messages", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("دریافت فهرست گفتگوها ناموفق بود.");
      }

      const data = (await response.json()) as {
        conversations: Conversation[];
      };

      setConversations(data.conversations);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "ارتباط با سرور برقرار نشد.",
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      if (!active || document.visibilityState !== "visible") {
        if (active) timer = setTimeout(poll, 5000);
        return;
      }

      await loadConversations();
      if (active) timer = setTimeout(poll, 5000);
    };

    void poll();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadConversations]);

  useEffect(() => {
    if (!selected?.userId) return;

    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const loadMessages = async () => {
      try {
        const response = await fetch(
          `/api/admin/support/messages?userId=${encodeURIComponent(selected.userId)}`,
          { cache: "no-store" },
        );

        if (!response.ok) {
          throw new Error("دریافت پیام‌های گفتگو ناموفق بود.");
        }

        const data = (await response.json()) as ConversationResponse;

        if (!active) return;

        setSelected((current) =>
          current?.userId === data.customer.id
            ? {
                ...current,
                name: data.customer.name,
                phone: data.customer.phone,
                unreadCount: 0,
              }
            : current,
        );
        setMessages(data.messages);
        setError("");
      } catch (cause) {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : "دریافت پیام‌ها ناموفق بود.",
          );
        }
      } finally {
        if (active) {
          setLoadingMessages(false);
          timer = setTimeout(loadMessages, 3000);
        }
      }
    };

    void loadMessages();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [selected?.userId]);

  useEffect(() => {
    const list = messagesRef.current;

    if (!list || !shouldScrollRef.current) return;

    list.scrollTop = list.scrollHeight;
  }, [messages]);

  function handleMessagesScroll() {
    const list = messagesRef.current;
    if (!list) return;

    shouldScrollRef.current =
      list.scrollHeight - list.scrollTop - list.clientHeight < 100;
  }

  function openConversation(conversation: Conversation) {
    shouldScrollRef.current = true;
    setError("");
    setMessages([]);
    setLoadingMessages(true);
    setSelected(conversation);
  }

  function backToList() {
    setSelected(null);
    setMessages([]);
    setText("");
    void loadConversations();
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = text.trim();
    if (!selected || !content || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch("/api/admin/support/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ userId: selected.userId, text: content }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ارسال پاسخ ناموفق بود.");
      }

      shouldScrollRef.current = true;
      setMessages((current) => [...current, data.message as SupportMessage]);
      setText("");
      void loadConversations();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "ارسال پاسخ ناموفق بود.",
      );
    } finally {
      setSending(false);
    }
  }

  if (selected) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden text-white">
        <header className="flex shrink-0 items-center gap-3 border-b border-white/10 pb-3">
          <button
            type="button"
            onClick={backToList}
            aria-label="بازگشت به فهرست گفتگوها"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 transition hover:bg-white/20"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>

          <div className="min-w-0 flex-1">
            <h3 className="truncate font-bold">{selected.name}</h3>
            <p dir="ltr" className="mt-1 text-left text-xs text-white/45">
              {selected.phone ?? "شماره در دسترس نیست"}
            </p>
          </div>
        </header>

        <div
          ref={messagesRef}
          onScroll={handleMessagesScroll}
          className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain py-4"
        >
          {loadingMessages && messages.length === 0 && (
            <p className="py-8 text-center text-sm text-white/40">در حال دریافت پیام‌ها...</p>
          )}

          {!loadingMessages && messages.length === 0 && (
            <p className="py-8 text-center text-sm text-white/40">هنوز پیامی در این گفتگو وجود ندارد.</p>
          )}

          {messages.map((message) => {
            const isAdmin = message.senderRole === "admin";

            return (
              <div key={message.id} className={`flex ${isAdmin ? "justify-start" : "justify-end"}`}>
                <article className={`max-w-[85%] rounded-2xl px-4 py-3 ${isAdmin ? "rounded-tr-sm bg-emerald-600/25 text-emerald-50" : "rounded-tl-sm bg-white/10 text-white/90"}`}>
                  <p className="mb-1 text-[11px] font-bold text-white/50">
                    {isAdmin ? "مدیریت" : selected.name}
                  </p>
                  <p className="whitespace-pre-wrap wrap-break-word text-sm leading-7">{message.text}</p>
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

        {error && <p role="alert" className="shrink-0 py-2 text-xs text-red-400">{error}</p>}

        <form onSubmit={sendMessage} className="flex shrink-0 items-end gap-2 border-t border-white/10 pt-3">
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={2000}
            rows={2}
            placeholder="پاسخ خود را بنویسید..."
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

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden text-white">
      <header className="shrink-0 border-b border-white/10 pb-3">
        <p className="text-xs text-white/50">پیام‌های خصوصی کاربران</p>
        <p className="mt-1 text-xs text-white/35">پیام‌های خوانده‌نشده در ابتدای فهرست قرار می‌گیرند.</p>
      </header>

      {error && <p role="alert" className="shrink-0 py-2 text-xs text-red-400">{error}</p>}

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain py-3">
        {loadingList && conversations.length === 0 && (
          <p className="py-8 text-center text-sm text-white/40">در حال دریافت گفتگوها...</p>
        )}

        {!loadingList && conversations.length === 0 && (
          <p className="py-8 text-center text-sm text-white/40">هنوز پیامی از کاربران دریافت نشده است.</p>
        )}

        {conversations.map((conversation) => (
          <button
            key={conversation.userId}
            type="button"
            onClick={() => openConversation(conversation)}
            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-right transition hover:bg-white/10 ${conversation.unreadCount > 0 ? "border-blue-400/30 bg-blue-500/10" : "border-white/10 bg-white/5"}`}
          >
            <div className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-sm font-bold text-white/75">
              {conversation.name.slice(0, 1)}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-bold">{conversation.name}</span>
                <time className="shrink-0 text-[10px] text-white/40">
                  {formatTime(conversation.latestMessageAt)}
                </time>
              </div>
              <p dir="ltr" className="mt-1 text-left text-[11px] text-white/40">{conversation.phone ?? "شماره نامشخص"}</p>
              <p className="mt-1 truncate text-xs text-white/55">
                {conversation.latestSenderRole === "admin" ? "شما: " : ""}
                {conversation.latestMessage}
              </p>
            </div>

            {conversation.unreadCount > 0 && (
              <span className="grid min-w-6 size-6 shrink-0 place-items-center rounded-full bg-blue-500 px-1 text-[10px] font-bold text-white">
                {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
