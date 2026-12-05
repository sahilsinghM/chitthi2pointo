import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { isAuthError, requirePublication, requireUser } from "../../../../lib/auth";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ sourceId: string }> }
) {
  try {
    const user = await requireUser();
    const publication = await requirePublication(user.id);
    const { sourceId } = await params;

    const { count } = await prisma.source.deleteMany({
      where: { id: sourceId, publicationId: publication.id }
    });
    if (count === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isAuthError(error)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("DELETE /api/sources failed", error);
    return NextResponse.json({ error: "Unable to delete source" }, { status: 500 });
  }
}
