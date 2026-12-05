import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { requirePublication, requireUser } from "../../../lib/auth";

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
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const publication = await requirePublication(user.id);
    const body = await request.json();

    const url = body?.url?.trim();
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return NextResponse.json({ error: "A valid URL is required" }, { status: 400 });
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return NextResponse.json({ error: "URL must be http(s)" }, { status: 400 });
    }
    const name = body?.name?.trim() || parsed.hostname;

    const source = await prisma.source.create({
      data: { publicationId: publication.id, name, url: parsed.toString() }
    });
    return NextResponse.json({ source });
  } catch (error) {
    return NextResponse.json({ error: "Unable to add source" }, { status: 400 });
  }
}
