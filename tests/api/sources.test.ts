/* @vitest-environment node */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE } from "../../app/api/sources/[sourceId]/route";
import { POST } from "../../app/api/sources/route";

vi.mock("../../lib/auth", () => ({
  requireUser: vi.fn().mockResolvedValue({ id: "user-1" }),
  requirePublication: vi.fn().mockResolvedValue({ id: "pub-1" })
}));

const { create, deleteMany } = vi.hoisted(() => ({
  create: vi.fn(),
  deleteMany: vi.fn()
}));

vi.mock("../../lib/prisma", () => ({
  prisma: {
    source: { create, deleteMany }
  }
}));

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/sources", {
      method: "POST",
      body: JSON.stringify(body)
    })
  );
}

beforeEach(() => {
  create.mockReset().mockResolvedValue({ id: "src-1", name: "Example" });
  deleteMany.mockReset().mockResolvedValue({ count: 1 });
});

describe("sources API", () => {
  it("creates a source scoped to the user's publication", async () => {
    const response = await post({ name: "Example", url: "https://example.com/feed" });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.source.id).toBe("src-1");
    expect(create).toHaveBeenCalledWith({
      data: { publicationId: "pub-1", name: "Example", url: "https://example.com/feed" }
    });
  });

  it("falls back to the hostname when no name is given", async () => {
    await post({ url: "https://example.com/feed" });

    expect(create.mock.calls[0][0].data.name).toBe("example.com");
  });

  it("rejects a URL that is not http(s)", async () => {
    const response = await post({ url: "ftp://example.com/feed" });

    expect(response.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it("deletes only sources owned by the user's publication", async () => {
    const response = await DELETE(new Request("http://localhost/api/sources/src-1"), {
      params: Promise.resolve({ sourceId: "src-1" })
    });

    expect(response.status).toBe(200);
    expect(deleteMany).toHaveBeenCalledWith({
      where: { id: "src-1", publicationId: "pub-1" }
    });
  });
});
