"use client";

import { useEffect, useState } from "react";

type Source = { id: string; name: string; url: string };

export default function SourceManager() {
  const [sources, setSources] = useState<Source[]>([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  // React 18 does not track async callbacks in useTransition, so isPending would
  // never cover the request. Track it explicitly instead.
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/sources")
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => {
        if (active) {
          setSources(data.sources ?? []);
        }
      })
      .catch(() => {
        if (active) {
          setError("Unable to load sources.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? "Unable to add source.");
        return;
      }
      setSources((current) => [data.source, ...current]);
      setName("");
      setUrl("");
    } catch {
      setError("Unable to add source.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError("");
    setDeletingId(id);
    try {
      const response = await fetch(`/api/sources/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "Unable to remove source.");
        return;
      }
      setSources((current) => current.filter((source) => source.id !== id));
    } catch {
      setError("Unable to remove source.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:flex-wrap"
      >
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm sm:w-48"
          placeholder="Name (optional)"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <input
          required
          type="url"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="https://example.com/feed.xml"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {submitting ? "Adding…" : "Add source"}
        </button>
        {error && <p className="w-full text-sm text-rose-600">{error}</p>}
      </form>

      <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading && <li className="p-4 text-sm text-slate-500">Loading…</li>}
        {!loading && sources.length === 0 && (
          <li className="p-4 text-sm text-slate-500">
            {error ? "Sources could not be loaded." : "No sources yet."}
          </li>
        )}
        {sources.map((source) => (
          <li key={source.id} className="flex items-center justify-between gap-3 p-4 text-sm">
            <div className="min-w-0">
              <p className="font-medium text-slate-900">{source.name}</p>
              <p className="break-all text-slate-500">{source.url}</p>
            </div>
            <button
              onClick={() => handleDelete(source.id)}
              disabled={deletingId === source.id}
              className="shrink-0 text-slate-500 hover:text-rose-600 disabled:opacity-60"
            >
              {deletingId === source.id ? "Removing…" : "Remove"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
