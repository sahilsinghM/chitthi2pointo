"use client";

import { useEffect, useState, useTransition } from "react";

type Source = { id: string; name: string; url: string };

export default function SourceManager() {
  const [sources, setSources] = useState<Source[]>([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    fetch("/api/sources")
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => setSources(data.sources ?? []))
      .catch(() => setError("Unable to load sources."));
  }, []);

  const handleAdd = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      setError("");
      const response = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Unable to add source.");
        return;
      }
      setSources((current) => [data.source, ...current]);
      setName("");
      setUrl("");
    });
  };

  const handleDelete = async (id: string) => {
    const response = await fetch(`/api/sources/${id}`, { method: "DELETE" });
    if (response.ok) {
      setSources((current) => current.filter((source) => source.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <input
          className="w-48 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Name (optional)"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <input
          required
          type="url"
          className="min-w-64 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="https://example.com/feed.xml"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Add source
        </button>
        {error && <p className="w-full text-sm text-red-600">{error}</p>}
      </form>

      <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-sm">
        {sources.length === 0 && (
          <li className="p-4 text-sm text-slate-500">No sources yet.</li>
        )}
        {sources.map((source) => (
          <li key={source.id} className="flex items-center justify-between p-4 text-sm">
            <div>
              <p className="font-medium text-slate-900">{source.name}</p>
              <p className="text-slate-500">{source.url}</p>
            </div>
            <button
              onClick={() => handleDelete(source.id)}
              className="text-slate-500 hover:text-red-600"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
