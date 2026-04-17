import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Params = { params: { id: string } };

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const alert = await prisma.alert.findFirst({
    where: { id: params.id, userId: session.user.id },
  });

  if (!alert) {
    return NextResponse.json({ error: "Alerta não encontrado" }, { status: 404 });
  }

  await prisma.alert.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
