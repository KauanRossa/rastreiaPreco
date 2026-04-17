import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const products = await prisma.product.findMany({
    where: { userId: session.user.id },
    include: {
      alerts: { where: { active: true }, select: { id: true, targetPrice: true, active: true } },
      priceHistory: {
        orderBy: { checkedAt: "asc" },
        select: { price: true, checkedAt: true },
        take: 120,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const totalAlerts = products.reduce((acc, p) => acc + p.alerts.length, 0);
  const totalSaved = products.reduce((acc, p) => {
    if (p.lowestPrice && p.highestPrice) return acc + (p.highestPrice - p.lowestPrice);
    return acc;
  }, 0);

  return (
    <DashboardClient
      initialProducts={JSON.parse(JSON.stringify(products))}
      stats={{
        totalProducts: products.length,
        totalAlerts,
        totalSaved,
        userName: session.user.name || session.user.email || "Usuário",
      }}
    />
  );
}
