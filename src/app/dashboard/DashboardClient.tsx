"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import Image from "next/image";
import {
  Package,
  Bell,
  TrendingDown,
  Plus,
  Trash2,
  RefreshCw,
  LogOut,
  BarChart3,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type PricePoint = { price: number; checkedAt: string };
type AlertItem = { id: string; targetPrice: number; active: boolean };
type Product = {
  id: string;
  name: string;
  url: string;
  image: string | null;
  store: string;
  currentPrice: number | null;
  lowestPrice: number | null;
  highestPrice: number | null;
  currency: string;
  active: boolean;
  lastChecked: string | null;
  priceHistory: PricePoint[];
  alerts: AlertItem[];
};

type Stats = {
  totalProducts: number;
  totalAlerts: number;
  totalSaved: number;
  userName: string;
};

function fmt(price: number | null) {
  if (!price) return "—";
  return price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function StoreBadge({ store }: { store: string }) {
  const map: Record<string, { label: string; color: string }> = {
    amazon: { label: "Amazon", color: "bg-amber-900 text-amber-300" },
    mercadolivre: { label: "Mercado Livre", color: "bg-yellow-900 text-yellow-300" },
    generico: { label: "Genérico", color: "bg-slate-700 text-slate-300" },
  };
  const s = map[store] || map.generico;
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${s.color}`}>
      {s.label}
    </span>
  );
}

export default function DashboardClient({
  initialProducts,
  stats,
}: {
  initialProducts: Product[];
  stats: Stats;
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [url, setUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [alertInputs, setAlertInputs] = useState<Record<string, string>>({});
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});

  // ── Add product ───────────────────────────────────────────────────────────
  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setAdding(true);
    setAddError("");

    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    const data = await res.json();
    setAdding(false);

    if (!res.ok) {
      setAddError(data.error || "Erro ao adicionar produto.");
      return;
    }

    setProducts((prev) => [{ ...data, priceHistory: [], alerts: [] }, ...prev]);
    setUrl("");
  }

  // ── Delete product ────────────────────────────────────────────────────────
  async function handleDelete(productId: string) {
    if (!confirm("Remover este produto e todos os alertas?")) return;
    await fetch(`/api/products/${productId}`, { method: "DELETE" });
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  }

  // ── Force check ───────────────────────────────────────────────────────────
  async function handleForceCheck(productId: string) {
    setLoadingStates((s) => ({ ...s, [productId]: true }));
    await fetch(`/api/products/${productId}/check`, { method: "POST" });
    setTimeout(() => setLoadingStates((s) => ({ ...s, [productId]: false })), 2000);
  }

  // ── Create alert ──────────────────────────────────────────────────────────
  async function handleCreateAlert(productId: string) {
    const rawValue = alertInputs[productId];
    if (!rawValue) return;
    const targetPrice = parseFloat(rawValue.replace(",", "."));
    if (isNaN(targetPrice) || targetPrice <= 0) return;

    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, targetPrice }),
    });

    if (res.ok) {
      const alert = await res.json();
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, alerts: [...p.alerts, alert] } : p
        )
      );
      setAlertInputs((s) => ({ ...s, [productId]: "" }));
    }
  }

  // ── Delete alert ──────────────────────────────────────────────────────────
  async function handleDeleteAlert(productId: string, alertId: string) {
    await fetch(`/api/alerts/${alertId}`, { method: "DELETE" });
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? { ...p, alerts: p.alerts.filter((a) => a.id !== alertId) }
          : p
      )
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <header className="border-b border-slate-800 px-6 py-4 sticky top-0 z-20 bg-slate-950/80 backdrop-blur">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span className="text-lg font-bold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
            RastreiaPreço
          </span>
          <div className="flex items-center gap-3">
            <span className="text-slate-400 text-sm hidden sm:block">
              Olá, {stats.userName.split(" ")[0]}
            </span>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="btn-secondary flex items-center gap-2 text-sm py-2 px-4"
            >
              <LogOut size={14} />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8 space-y-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            {
              icon: <Package size={20} className="text-indigo-400" />,
              label: "Produtos monitorados",
              value: stats.totalProducts,
            },
            {
              icon: <Bell size={20} className="text-violet-400" />,
              label: "Alertas ativos",
              value: stats.totalAlerts,
            },
            {
              icon: <TrendingDown size={20} className="text-emerald-400" />,
              label: "Variação máx. observada",
              value: fmt(stats.totalSaved),
            },
          ].map((s) => (
            <div key={s.label} className="card p-5">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-800">{s.icon}</div>
                <div>
                  <p className="text-xs text-slate-500">{s.label}</p>
                  <p className="text-xl font-bold">{s.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add product form */}
        <div className="card p-6">
          <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <Plus size={18} className="text-indigo-400" />
            Monitorar novo produto
          </h2>
          <form onSubmit={handleAddProduct} className="flex gap-3 flex-col sm:flex-row">
            <input
              type="url"
              className="input flex-1"
              placeholder="https://www.amazon.com.br/dp/... ou https://www.mercadolivre.com.br/..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary flex items-center gap-2 whitespace-nowrap" disabled={adding}>
              {adding ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  Buscando...
                </>
              ) : (
                <>
                  <Plus size={16} />
                  Adicionar
                </>
              )}
            </button>
          </form>
          {addError && (
            <p className="mt-3 text-red-400 text-sm flex items-center gap-2">
              <AlertCircle size={14} />
              {addError}
            </p>
          )}
          <p className="mt-3 text-xs text-slate-500">
            Suportado: Amazon Brasil e Mercado Livre
          </p>
        </div>

        {/* Products list */}
        <div className="space-y-4">
          <h2 className="font-semibold text-lg flex items-center gap-2">
            <BarChart3 size={18} className="text-indigo-400" />
            Produtos ({products.length})
          </h2>

          {products.length === 0 && (
            <div className="card p-12 text-center text-slate-500">
              <Package size={40} className="mx-auto mb-4 opacity-40" />
              <p>Nenhum produto monitorado ainda.</p>
              <p className="text-sm mt-1">Cole uma URL acima para começar!</p>
            </div>
          )}

          {products.map((product) => {
            const isOpen = expanded === product.id;
            const chartData = product.priceHistory.map((h) => ({
              date: format(new Date(h.checkedAt), "dd/MM HH:mm", { locale: ptBR }),
              price: h.price,
            }));

            return (
              <div key={product.id} className="card overflow-hidden">
                {/* Product header */}
                <div className="p-5">
                  <div className="flex items-start gap-4">
                    {product.image && (
                      <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-700 bg-white flex-shrink-0">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          className="object-contain p-1"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-medium text-sm leading-snug line-clamp-2 mb-1">
                            {product.name}
                          </h3>
                          <div className="flex items-center gap-2 flex-wrap">
                            <StoreBadge store={product.store} />
                            {product.lastChecked && (
                              <span className="text-xs text-slate-500">
                                Verificado{" "}
                                {format(new Date(product.lastChecked), "dd/MM 'às' HH:mm", {
                                  locale: ptBR,
                                })}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <a
                            href={product.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                            title="Abrir produto"
                          >
                            <ExternalLink size={14} />
                          </a>
                          <button
                            onClick={() => handleForceCheck(product.id)}
                            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                            title="Verificar preço agora"
                            disabled={loadingStates[product.id]}
                          >
                            <RefreshCw
                              size={14}
                              className={loadingStates[product.id] ? "animate-spin" : ""}
                            />
                          </button>
                          <button
                            onClick={() => handleDelete(product.id)}
                            className="p-2 rounded-lg hover:bg-red-900/40 text-slate-400 hover:text-red-400 transition-colors"
                            title="Remover produto"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Price info */}
                      <div className="flex items-center gap-4 mt-3 flex-wrap">
                        <div>
                          <p className="text-xs text-slate-500">Atual</p>
                          <p className="text-2xl font-bold text-emerald-400">
                            {fmt(product.currentPrice)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Menor</p>
                          <p className="font-semibold text-indigo-400">
                            {fmt(product.lowestPrice)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Maior</p>
                          <p className="font-semibold text-slate-400">
                            {fmt(product.highestPrice)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Alertas</p>
                          <p className="font-semibold">
                            {product.alerts.length > 0 ? (
                              <span className="flex items-center gap-1 text-violet-400">
                                <Bell size={13} />
                                {product.alerts.length}
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Toggle */}
                  <button
                    onClick={() => setExpanded(isOpen ? null : product.id)}
                    className="mt-4 flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
                  >
                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    {isOpen ? "Ocultar detalhes" : "Ver gráfico e alertas"}
                  </button>
                </div>

                {/* Expanded area */}
                {isOpen && (
                  <div className="border-t border-slate-800 p-5 space-y-6">
                    {/* Chart */}
                    {chartData.length > 1 ? (
                      <div>
                        <h4 className="text-sm font-medium text-slate-300 mb-3">
                          Histórico de preços
                        </h4>
                        <div className="h-48">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                              <defs>
                                <linearGradient id={`grad-${product.id}`} x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                              <XAxis
                                dataKey="date"
                                tick={{ fill: "#64748b", fontSize: 11 }}
                                tickLine={false}
                                axisLine={false}
                              />
                              <YAxis
                                tick={{ fill: "#64748b", fontSize: 11 }}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(v) => `R$${v}`}
                                width={70}
                              />
                              <Tooltip
                                contentStyle={{
                                  background: "#0f172a",
                                  border: "1px solid #1e293b",
                                  borderRadius: 8,
                                  fontSize: 12,
                                }}
                                formatter={(v: number) => [fmt(v), "Preço"]}
                              />
                              <Area
                                type="monotone"
                                dataKey="price"
                                stroke="#6366f1"
                                strokeWidth={2}
                                fill={`url(#grad-${product.id})`}
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    ) : (
                      <div className="text-slate-500 text-sm text-center py-4">
                        Histórico insuficiente para exibir gráfico.
                      </div>
                    )}

                    {/* Alerts */}
                    <div>
                      <h4 className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
                        <Bell size={14} className="text-violet-400" />
                        Alertas de preço
                      </h4>

                      {product.alerts.length > 0 && (
                        <div className="space-y-2 mb-4">
                          {product.alerts.map((alert) => (
                            <div
                              key={alert.id}
                              className="flex items-center justify-between bg-slate-800 rounded-lg px-4 py-2.5"
                            >
                              <div className="flex items-center gap-2">
                                <CheckCircle2 size={14} className="text-emerald-400" />
                                <span className="text-sm">
                                  Notificar quando ≤{" "}
                                  <span className="font-semibold text-indigo-400">
                                    {fmt(alert.targetPrice)}
                                  </span>
                                </span>
                              </div>
                              <button
                                onClick={() => handleDeleteAlert(product.id, alert.id)}
                                className="text-slate-500 hover:text-red-400 transition-colors"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Create alert form */}
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                            R$
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            className="input pl-9"
                            placeholder="Preço alvo (ex: 1299.90)"
                            value={alertInputs[product.id] || ""}
                            onChange={(e) =>
                              setAlertInputs((s) => ({ ...s, [product.id]: e.target.value }))
                            }
                          />
                        </div>
                        <button
                          onClick={() => handleCreateAlert(product.id)}
                          className="btn-primary flex items-center gap-1.5 whitespace-nowrap text-sm"
                        >
                          <Bell size={14} />
                          Criar alerta
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
