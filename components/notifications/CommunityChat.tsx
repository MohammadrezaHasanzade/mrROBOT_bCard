"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";

interface ChatMessage {
  id: string;
  userId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

interface Viewer {
  id: string;
  name: string;
}

interface CommunityResponse {
  viewer: Viewer | null;
  messages: ChatMessage[];
}

export default function CommunityChat() {
  const router = useRouter();

  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const listRef = useRef<HTMLDivElement>(null);
  const shouldScrollRef = useRef(true);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function loadMessages() {
      try {
        const response = await fetch("/api/community/messages", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("دریافت پیام‌ها ناموفق بود.");
        }

        const data = (await response.json()) as CommunityResponse;

        if (!active) return;

        setViewer(data.viewer);
        setMessages(data.messages);
        setError("");
      } catch {
        if (active) {
          setError("ارتباط با گروه برقرار نشد.");
        }
      } finally {
        if (active) {
          setLoading(false);
          timer = setTimeout(loadMessages, 3000);
        }
      }
    }

    void loadMessages();

    return () => {
      active = false;
      clearTimeout(timer);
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
      const response = await fetch("/api/community/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: content }),
      });

      const data = await response.json();

      if (response.status === 401) {
        setViewer(null);
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "ارسال پیام ناموفق بود.");
      }

      shouldScrollRef.current = true;

      setMessages((current) => {
        if (current.some((item) => item.id === data.message.id)) {
          return current;
        }

        return [...current, data.message];
      });

      setText("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "ارسال پیام ناموفق بود.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden text-white">
      <div className="shrink-0 border-b border-white/10 pb-3">
        <p className="mt-1 text-xs text-white/45">
          گفتگو با سایر کاربران
        </p>
      </div>

      <div
        ref={listRef}
        onScroll={handleListScroll}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain py-4"
      >
        {loading && (
          <p className="text-center text-sm text-white/40">
            در حال دریافت پیام‌ها...
          </p>
        )}

        {!loading && messages.length === 0 && (
          <p className="py-8 text-center text-sm text-white/40">
            هنوز پیامی ارسال نشده است. اولین پیام را شما ارسال کنید.
          </p>
        )}

        {messages.map((message) => {
          const isMine = message.userId === viewer?.id;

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
                      : "rounded-tl-sm bg-white/10 text-white/85"
                  }
                `}
              >
                {!isMine && (
                  <p className="mb-1 text-xs font-bold text-emerald-300">
                    {message.senderName}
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

      {viewer ? (
        <form
          onSubmit={sendMessage}
          className="flex shrink-0 items-end gap-2 border-t border-white/10 pt-3"
        >
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="پیام خود را بنویسید..."
            className="min-h-11 flex-1 resize-none rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-white/35 focus:border-blue-400/50"
          />

          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="h-11 shrink-0 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sending ? "..." : "ارسال"}
          </button>
        </form>
      ) : (
        <div className="shrink-0 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => router.push("/profile")}
            className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-500"
          >
            ثبت‌نام کنید یا وارد شوید
          </button>
        </div>
      )}
    </div>
  );
}