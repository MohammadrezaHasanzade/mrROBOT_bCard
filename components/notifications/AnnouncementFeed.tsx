"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

interface Announcement {
  id: string;
  title: string;
  body: string;
  publishedAt: string | null;
  isRead: boolean | null;
}

interface AnnouncementResponse {
  authenticated: boolean;
  announcements: Announcement[];
}

function subscribeNotificationPermission(callback: () => void) {
  window.addEventListener("focus", callback);
  document.addEventListener("visibilitychange", callback);
  window.addEventListener("notificationpermissionchange", callback);

  return () => {
    window.removeEventListener("focus", callback);
    document.removeEventListener("visibilitychange", callback);
    window.removeEventListener("notificationpermissionchange", callback);
  };
}

function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (!("Notification" in window)) {
    return "unsupported";
  }

  return Notification.permission;
}

function getServerNotificationPermission() {
  return "default" as const;
}

export default function AnnouncementFeed() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [authenticated, setAuthenticated] = useState(false);
  const permission = useSyncExternalStore(
    subscribeNotificationPermission,
    getNotificationPermission,
    getServerNotificationPermission,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newMessage, setNewMessage] = useState("");

  const initializedRef = useRef(false);
  const seenIdsRef = useRef(new Set<string>());

  const notify = useCallback((announcement: Announcement) => {
    setNewMessage(announcement.title);

    if ("Notification" in window && Notification.permission === "granted") {
      const notification = new Notification(announcement.title, {
        body: announcement.body,
        icon: "/icons/icon-192.png",
        tag: announcement.id,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    }

    window.setTimeout(() => {
      setNewMessage((current) =>
        current === announcement.title ? "" : current,
      );
    }, 5000);
  }, []);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | null = null;
    let inFlight = false;
    let retryDelay = 30_000;

    function schedule() {
      clearTimeout(timer);

      if (!active || document.hidden) return;

      timer = setTimeout(() => {
        void loadAnnouncements();
      }, retryDelay);
    }

    async function loadAnnouncements() {
      if (!active || document.hidden || inFlight) return;

      inFlight = true;
      controller = new AbortController();

      try {
        const response = await fetch("/api/announcements", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("دریافت اطلاعیه‌ها ناموفق بود.");
        }

        const data = (await response.json()) as AnnouncementResponse;

        if (!active) return;

        setAuthenticated(data.authenticated);
        setAnnouncements(data.announcements);

        const incoming = data.announcements.filter(
          (item) => !seenIdsRef.current.has(item.id),
        );

        if (initializedRef.current) {
          incoming.forEach((item) => notify(item));
        }

        data.announcements.forEach((item) => {
          seenIdsRef.current.add(item.id);
        });

        initializedRef.current = true;
        retryDelay = 30_000;
        setError("");
      } catch (cause) {
        if (
          active &&
          !(cause instanceof DOMException && cause.name === "AbortError")
        ) {
          setError("ارتباط با سرور برقرار نشد.");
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
      if (document.hidden) {
        clearTimeout(timer);
        controller?.abort();
        return;
      }

      void loadAnnouncements();
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    void loadAnnouncements();

    return () => {
      active = false;
      clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [notify]);

  async function enableNotifications() {
    if (!("Notification" in window)) return;

    await Notification.requestPermission();

    window.dispatchEvent(new Event("notificationpermissionchange"));
  }

  async function markAsRead(id: string) {
    if (!authenticated) return;

    try {
      const response = await fetch(`/api/announcements/${id}/read`, {
        method: "POST",
      });

      if (!response.ok) return;

      setAnnouncements((current) =>
        current.map((item) =>
          item.id === id ? { ...item, isRead: true } : item,
        ),
      );
    } catch {
      setError("ثبت وضعیت اطلاعیه انجام نشد.");
    }
  }

  const unreadCount = announcements.filter(
    (item) => item.isRead === false,
  ).length;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 text-white">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <div>
          <p className="mt-1 text-xs text-white/50">
            {unreadCount} اطلاعیه خوانده‌نشده
          </p>
        </div>

        {permission === "default" && (
          <button
            type="button"
            onClick={enableNotifications}
            className="rounded-xl bg-blue-500/20 px-3 py-2 text-xs text-blue-300 transition hover:bg-blue-500/30"
          >
            فعال‌سازی اعلان
          </button>
        )}

        {permission === "denied" && (
          <span className="text-xs text-white/40">اعلان مرورگر مسدود است</span>
        )}
      </div>

      {newMessage && (
        <div
          role="status"
          className="shrink-0 rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-sm text-emerald-200"
        >
          اطلاعیه جدید: {newMessage}
        </div>
      )}

      {error && <p className="shrink-0 text-xs text-red-400">{error}</p>}

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain">
        {loading && announcements.length === 0 && (
          <p className="py-8 text-center text-sm text-white/40">
            در حال دریافت اطلاعیه‌ها...
          </p>
        )}

        {!loading && announcements.length === 0 && (
          <p className="py-8 text-center text-sm text-white/40">
            هنوز اطلاعیه‌ای منتشر نشده است.
          </p>
        )}

        {announcements.map((item) => (
          <article
            key={item.id}
            className={`
              rounded-2xl border p-4
              transition-colors
              ${
                item.isRead === false
                  ? "border-blue-400/30 bg-blue-500/10"
                  : "border-white/10 bg-white/5"
              }
            `}
          >
            <div className="flex items-start justify-between gap-2">
              <h4 className="font-bold text-white">{item.title}</h4>

              {item.isRead === false && (
                <span className="size-2 shrink-0 rounded-full bg-blue-400" />
              )}
            </div>

            <p className="mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-7 text-white/65">
              {item.body}
            </p>

            <div className="mt-3 flex items-center justify-between">
              <time className="text-[11px] text-white/35">
                {item.publishedAt
                  ? new Date(item.publishedAt).toLocaleString("fa-IR")
                  : ""}
              </time>

              {authenticated && item.isRead === false && (
                <button
                  type="button"
                  onClick={() => void markAsRead(item.id)}
                  className="text-xs text-blue-300 hover:text-blue-200"
                >
                  خواندم
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
