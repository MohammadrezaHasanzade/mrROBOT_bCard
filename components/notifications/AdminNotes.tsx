"use client";

import { useCallback, useEffect, useState } from "react";

interface AdminNote {
  id: string;
  text: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AdminNotes() {
  const [notes, setNotes] = useState<AdminNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadNotes = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/notes", { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "دریافت یادداشت‌ها ناموفق بود.");
      }

      setNotes(data.notes as AdminNote[]);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "دریافت یادداشت‌ها ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      if (document.visibilityState === "visible") await loadNotes();
      if (active) timer = setTimeout(poll, 15000);
    };

    void poll();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadNotes]);

  async function updateNote(id: string, patch: { text?: string; isPinned?: boolean }) {
    setBusyId(id);
    setError("");

    try {
      const response = await fetch(`/api/admin/notes/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(patch),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "ویرایش یادداشت ناموفق بود.");

      setEditingId(null);
      await loadNotes();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ویرایش یادداشت ناموفق بود.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteNote(note: AdminNote) {
    if (!window.confirm("این یادداشت حذف شود؟")) return;

    setBusyId(note.id);
    setError("");

    try {
      const response = await fetch(`/api/admin/notes/${encodeURIComponent(note.id)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "حذف یادداشت ناموفق بود.");

      setNotes((current) => current.filter((item) => item.id !== note.id));
      if (editingId === note.id) setEditingId(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حذف یادداشت ناموفق بود.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-white">
      <div className="shrink-0">
        <p className="text-xs text-white/50">یادداشت‌های ثبت‌شده توسط مدیریت</p>
      </div>

      {error && <p role="alert" className="shrink-0 text-xs text-red-400">{error}</p>}

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain">
        {loading && notes.length === 0 && (
          <p className="py-8 text-center text-sm text-white/40">در حال دریافت یادداشت‌ها...</p>
        )}

        {!loading && notes.length === 0 && (
          <p className="py-8 text-center text-sm text-white/40">هنوز یادداشتی ثبت نشده است.</p>
        )}

        {notes.map((note) => (
          <article
            key={note.id}
            className={`rounded-2xl border p-4 ${note.isPinned ? "border-amber-400/30 bg-amber-500/10" : "border-white/10 bg-white/5"}`}
          >
            {editingId === note.id ? (
              <div className="space-y-3">
                <textarea
                  value={editText}
                  onChange={(event) => setEditText(event.target.value)}
                  maxLength={10000}
                  rows={5}
                  className="w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-sm leading-7 text-white outline-none focus:border-emerald-400/50"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === note.id || !editText.trim()}
                    onClick={() => void updateNote(note.id, { text: editText })}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold disabled:opacity-40"
                  >
                    {busyId === note.id ? "در حال ذخیره..." : "ذخیره تغییرات"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-lg bg-white/10 px-4 py-2 text-xs"
                  >
                    انصراف
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="whitespace-pre-wrap wrap-break-word text-sm leading-7 text-white/85">{note.text}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <time className="text-[10px] text-white/40">
                    {new Date(note.updatedAt).toLocaleString("fa-IR")}
                  </time>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === note.id}
                      onClick={() => void updateNote(note.id, { isPinned: !note.isPinned })}
                      className={`rounded-lg px-3 py-2 text-xs transition ${note.isPinned ? "bg-amber-500/20 text-amber-300" : "bg-white/10 text-white/70 hover:bg-white/20"}`}
                    >
                      {note.isPinned ? "برداشتن سنجاق" : "سنجاق مهم"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(note.id);
                        setEditText(note.text);
                      }}
                      className="rounded-lg bg-blue-500/15 px-3 py-2 text-xs text-blue-300 hover:bg-blue-500/25"
                    >
                      ویرایش
                    </button>
                    <button
                      type="button"
                      disabled={busyId === note.id}
                      onClick={() => void deleteNote(note)}
                      className="rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-300 hover:bg-red-500/25 disabled:opacity-40"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              </>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
