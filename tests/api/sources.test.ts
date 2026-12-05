/* @vitest-environment node */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE } from "../../app/api/sources/[sourceId]/route";
import { GET, POST } from "../../app/api/sources/route";

const { requireUser, requirePublication, findMany, create, deleteMany } = vi.hoisted(
  () => ({
    requireUser: vi.fn(),
    requirePublication: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    deleteMany: vi.fn()
  })
);

vi.mock("../../lib/auth", () => ({
  requireUser,
  requirePublication,
  isAuthError: (error: unknown) =>
    error instanceof Error &&
    (error.message === "Unauthorized" || error.message === "Publication not found")
}));

vi.mock("../../lib/prisma", () => ({
  prisma: {
    source: { findMany, create, deleteMany }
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

function del(sourceId: string) {
  return DELETE(new Request(`http://localhost/api/sources/${sourceId}`), {
    params: Promise.resolve({ sourceId })
  });
}

beforeEach(() => {
  requireUser.mockReset().mockResolvedValue({ id: "user-1" });
  requirePublication.mockReset().mockResolvedValue({ id: "pub-1" });
  findMany.mockReset().mockResolvedValue([]);
  create.mockReset().mockResolvedValue({ id: "src-1", name: "Example" });
  deleteMany.mockReset().mockResolvedValue({ count: 1 });
});

describe("sources API", () => {
  it("lists sources for the user's publication, newest first", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(findMany).toHaveBeenCalledWith({
      where: { publicationId: "pub-1" },
      orderBy: { createdAt: "desc" }
    });
    expect((await response.json()).sources).toEqual([]);
  });

  it("returns 401 when the user is not authenticated", async () => {
    requireUser.mockRejectedValueOnce(new Error("Unauthorized"));

    const response = await GET();

    expect(response.status).toBe(401);
    expect(findMany).not.toHaveBeenCalled();
  });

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

  it("strips credentials from the URL before storing it", async () => {
    await post({ url: "https://user:secret@example.com/feed" });

    expect(create.mock.calls[0][0].data.url).toBe("https://example.com/feed");
  });

  it("rejects a URL that is not http(s)", async () => {
    const response = await post({ url: "ftp://example.com/feed" });

    expect(response.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it.each([{}, { url: "" }, { url: "   " }, { url: 123 }, { url: "not-a-url" }])(
    "rejects an unusable url payload %o",
    async (body) => {
      const response = await post(body);

      expect(response.status).toBe(400);
      expect(create).not.toHaveBeenCalled();
    }
  );

  it("rejects a name longer than 200 characters", async () => {
    const response = await post({
      name: "x".repeat(201),
      url: "https://example.com/feed"
    });

    expect(response.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it("returns 409 when the URL is already added", async () => {
    create.mockRejectedValueOnce(Object.assign(new Error("unique"), { code: "P2002" }));

    const response = await post({ url: "https://example.com/feed" });

    expect(response.status).toBe(409);
  });

  it("deletes only sources owned by the user's publication", async () => {
    const response = await del("src-1");

    expect(response.status).toBe(200);
    expect(deleteMany).toHaveBeenCalledWith({
      where: { id: "src-1", publicationId: "pub-1" }
    });
  });

  it("returns 404 when nothing was deleted", async () => {
    deleteMany.mockResolvedValueOnce({ count: 0 });

    const response = await del("someone-elses-source");

    expect(response.status).toBe(404);
  });

  it("returns 401 on delete when unauthenticated", async () => {
    requireUser.mockRejectedValueOnce(new Error("Unauthorized"));

    const response = await del("src-1");

    expect(response.status).toBe(401);
    expect(deleteMany).not.toHaveBeenCalled();
  });
});
