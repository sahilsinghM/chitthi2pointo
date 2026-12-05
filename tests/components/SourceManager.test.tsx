import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SourceManager from "../../app/components/SourceManager";

describe("SourceManager", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders loaded sources", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          sources: [{ id: "src-1", name: "Example", url: "https://example.com/feed" }]
        })
      })
    );

    render(<SourceManager />);

    expect(await screen.findByText("Example")).toBeInTheDocument();
  });

  it("shows an error when loading fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));

    render(<SourceManager />);

    expect(await screen.findByText("Unable to load sources.")).toBeInTheDocument();
    expect(screen.getByText("Sources could not be loaded.")).toBeInTheDocument();
  });

  it("adds a source via the API", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ sources: [] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          source: { id: "src-2", name: "example.com", url: "https://example.com/feed" }
        })
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<SourceManager />);

    await user.type(
      screen.getByPlaceholderText("https://example.com/feed.xml"),
      "https://example.com/feed"
    );
    await user.click(screen.getByRole("button", { name: "Add source" }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/sources", expect.any(Object))
    );
    expect(await screen.findByText("https://example.com/feed")).toBeInTheDocument();
  });

  it("keeps the row and shows an error when removal fails", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sources: [{ id: "src-1", name: "Example", url: "https://example.com/feed" }]
        })
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "Unable to delete source" })
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<SourceManager />);

    await user.click(await screen.findByRole("button", { name: "Remove" }));

    expect(await screen.findByText("Unable to delete source")).toBeInTheDocument();
    expect(screen.getByText("Example")).toBeInTheDocument();
  });
});
