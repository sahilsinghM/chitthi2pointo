import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { requirePublication, requireUser } from "../../../../lib/auth";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ sourceId: string }> }
) {
  try {
    const user = await requireUser();
    const publication = await requirePublication(user.id);
    const { sourceId } = await params;

    await prisma.source.deleteMany({
      where: { id: sourceId, publicationId: publication.id }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
