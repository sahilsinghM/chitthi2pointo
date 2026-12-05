import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { isAuthError, requirePublication, requireUser } from "../../../lib/auth";

export async function GET() {
  try {
    const user = await requireUser();
    const publication = await requirePublication(user.id);
    const sources = await prisma.source.findMany({
      where: { publicationId: publication.id },
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json({ sources });
  } catch (error) {
    if (isAuthError(error)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("GET /api/sources failed", error);
    return NextResponse.json({ error: "Unable to load sources" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const publication = await requirePublication(user.id);
    const body = await request.json();

    const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";
    if (!rawUrl) {
      return NextResponse.json({ error: "A valid URL is required" }, { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return NextResponse.json({ error: "A valid URL is required" }, { status: 400 });
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return NextResponse.json({ error: "URL must be http(s)" }, { status: 400 });
    }

    // Credentials in a stored feed URL would be shown in the dashboard and
    // replayed by any future fetcher, so drop them.
    parsed.username = "";
    parsed.password = "";
    const url = parsed.toString();
    if (url.length > 2048) {
      return NextResponse.json(
        { error: "URL must be 2048 characters or fewer" },
        { status: 400 }
      );
    }

    const rawName = typeof body?.name === "string" ? body.name.trim() : "";
    const name = rawName || parsed.hostname;
    if (name.length > 200) {
      return NextResponse.json(
        { error: "Name must be 200 characters or fewer" },
        { status: 400 }
      );
    }

    const source = await prisma.source.create({
      data: { publicationId: publication.id, name, url }
    });
    return NextResponse.json({ source });
  } catch (error) {
    if (isAuthError(error)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json({ error: "This URL is already added" }, { status: 409 });
    }
    console.error("POST /api/sources failed", error);
    return NextResponse.json({ error: "Unable to add source" }, { status: 500 });
  }
}
