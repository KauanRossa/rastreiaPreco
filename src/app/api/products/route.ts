import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { addProductSchema } from "@/lib/schemas";
import { scrapeProduct, detectStore } from "@/lib/scraper";
import { scheduleRecurringCheck } from "@/lib/queue";

// GET /api/products — lista produtos do usuário
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const products = await prisma.product.findMany({
    where: { userId: session.user.id },
    include: {
      alerts: { where: { active: true }, select: { id: true, targetPrice: true } },
      priceHistory: {
        orderBy: { checkedAt: "asc" },
        select: { price: true, checkedAt: true },
        take: 100,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(products);
}

// POST /api/products — adiciona produto
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = addProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  const { url } = parsed.data;

  // Verifica se produto já existe para o usuário
  const existing = await prisma.product.findFirst({
    where: { userId: session.user.id, url },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Você já está monitorando este produto" },
      { status: 409 }
    );
  }

  // Scraping inicial
  let scraped;
  try {
    scraped = await scrapeProduct(url);
  } catch {
    return NextResponse.json(
      { error: "Não foi possível obter dados do produto. Verifique a URL." },
      { status: 422 }
    );
  }

  const product = await prisma.product.create({
    data: {
      userId: session.user.id,
      url,
      name: scraped.name || "Produto sem nome",
      image: scraped.image,
      store: detectStore(url),
      currentPrice: scraped.price || null,
      lowestPrice: scraped.price || null,
      highestPrice: scraped.price || null,
      currency: scraped.currency,
      lastChecked: new Date(),
    },
  });

  // Salva primeiro histórico
  if (scraped.price) {
    await prisma.priceHistory.create({
      data: { productId: product.id, price: scraped.price },
    });
  }

  // Agenda verificações recorrentes a cada 6h
  await scheduleRecurringCheck(product.id);

  return NextResponse.json(product, { status: 201 });
}
