import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createAlertSchema } from "@/lib/schemas";

// GET /api/alerts — lista alertas do usuário
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const alerts = await prisma.alert.findMany({
    where: { userId: session.user.id },
    include: {
      product: { select: { name: true, currentPrice: true, image: true, store: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(alerts);
}

// POST /api/alerts — cria alerta
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { productId, targetPrice } = parsed.data;

  // Verifica ownership do produto
  const product = await prisma.product.findFirst({
    where: { id: productId, userId: session.user.id },
  });

  if (!product) {
    return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });
  }

  const alert = await prisma.alert.create({
    data: {
      userId: session.user.id,
      productId,
      targetPrice,
    },
  });

  return NextResponse.json(alert, { status: 201 });
}
