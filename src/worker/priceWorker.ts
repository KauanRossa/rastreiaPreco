#!/usr/bin/env node
/**
 * Worker BullMQ — roda separado do Next.js
 * node -r ts-node/register src/worker/priceWorker.ts
 * ou: npx tsx src/worker/priceWorker.ts
 */

import { Worker, Job } from "bullmq";
import IORedis from "ioredis";
import { PrismaClient } from "@prisma/client";
import { scrapeProduct } from "../lib/scraper";
import { sendPriceAlertEmail } from "../lib/email";

const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

const prisma = new PrismaClient();

async function processJob(job: Job<{ productId: string }>) {
  const { productId } = job.data;
  console.log(`[worker] Verificando produto ${productId}...`);

  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { user: true, alerts: { where: { active: true } } },
  });

  if (!product || !product.active) {
    console.log(`[worker] Produto ${productId} não encontrado ou inativo.`);
    return;
  }

  let scraped;
  try {
    scraped = await scrapeProduct(product.url);
  } catch (err) {
    console.error(`[worker] Erro no scraping de ${product.url}:`, err);
    throw err; // BullMQ fará retry
  }

  if (!scraped.price || scraped.price <= 0) {
    console.warn(`[worker] Preço inválido para ${productId}: ${scraped.price}`);
    return;
  }

  // Salva histórico
  await prisma.priceHistory.create({
    data: { productId, price: scraped.price },
  });

  // Atualiza produto
  await prisma.product.update({
    where: { id: productId },
    data: {
      name: scraped.name || product.name,
      image: scraped.image || product.image,
      currentPrice: scraped.price,
      lastChecked: new Date(),
      lowestPrice: product.lowestPrice
        ? Math.min(product.lowestPrice, scraped.price)
        : scraped.price,
      highestPrice: product.highestPrice
        ? Math.max(product.highestPrice, scraped.price)
        : scraped.price,
    },
  });

  console.log(`[worker] ${product.name}: R$ ${scraped.price}`);

  // Verifica alertas
  for (const alert of product.alerts) {
    if (scraped.price <= alert.targetPrice) {
      console.log(`[worker] Alerta disparado! ${alert.id}`);

      // Envia e-mail
      try {
        await sendPriceAlertEmail({
          to: product.user.email,
          userName: product.user.name || "Usuário",
          productName: scraped.name || product.name,
          productUrl: product.url,
          productImage: scraped.image || product.image,
          currentPrice: scraped.price,
          targetPrice: alert.targetPrice,
        });
      } catch (err) {
        console.error("[worker] Erro ao enviar e-mail:", err);
      }

      // Desativa alerta para não repetir
      await prisma.alert.update({
        where: { id: alert.id },
        data: { active: false, triggeredAt: new Date() },
      });
    }
  }
}

const worker = new Worker("price-check", processJob, {
  connection,
  concurrency: 5,
});

worker.on("completed", (job) => {
  console.log(`[worker] Job ${job.id} concluído.`);
});

worker.on("failed", (job, err) => {
  console.error(`[worker] Job ${job?.id} falhou:`, err.message);
});

console.log("[worker] Worker de preços iniciado. Aguardando jobs...");

process.on("SIGTERM", async () => {
  await worker.close();
  await prisma.$disconnect();
  process.exit(0);
});
