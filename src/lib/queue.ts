import { Queue } from "bullmq";
import IORedis from "ioredis";

export const redisConnection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

export const priceCheckQueue = new Queue("price-check", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
});

export async function scheduleProductCheck(productId: string, delay = 0) {
  await priceCheckQueue.add(
    "check-price",
    { productId },
    {
      delay,
      jobId: `check-${productId}-${Date.now()}`,
    }
  );
}

export async function scheduleRecurringCheck(productId: string) {
  // Verifica a cada 6 horas
  await priceCheckQueue.add(
    "check-price",
    { productId },
    {
      repeat: { every: 6 * 60 * 60 * 1000 },
      jobId: `recurring-${productId}`,
    }
  );
}
