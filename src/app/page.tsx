import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import {
  Bell,
  TrendingDown,
  ShieldCheck,
  Zap,
  BarChart3,
  ArrowRight,
} from "lucide-react";

export default async function HomePage() {
  const session = await auth();
  if (session) redirect("/dashboard");

  return (
    <main className="min-h-screen">
      {/* Nav */}
      <nav className="border-b border-slate-800 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <span className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
            RastreiaPreço
          </span>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-slate-400 hover:text-white text-sm transition-colors">
              Entrar
            </Link>
            <Link href="/register" className="btn-primary text-sm py-2 px-4">
              Começar grátis
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-indigo-950 text-indigo-300 text-xs font-semibold px-3 py-1.5 rounded-full border border-indigo-800 mb-6">
          <Zap size={12} />
          Amazon &amp; Mercado Livre
        </div>
        <h1 className="text-5xl md:text-6xl font-extrabold leading-tight tracking-tight mb-6">
          Nunca pague mais do{" "}
          <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
            que o necessário
          </span>
        </h1>
        <p className="text-slate-400 text-xl max-w-2xl mx-auto mb-10">
          Cole a URL de qualquer produto, defina o preço alvo e receba um
          e-mail assim que o preço cair. Simples assim.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/register" className="btn-primary inline-flex items-center gap-2 text-base py-3 px-7">
            Criar conta gratuita <ArrowRight size={18} />
          </Link>
          <Link href="/login" className="btn-secondary inline-flex items-center gap-2 text-base py-3 px-7">
            Já tenho conta
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: <TrendingDown className="text-emerald-400" size={28} />,
            title: "Histórico de preços",
            desc: "Visualize gráficos com a evolução do preço ao longo do tempo e tome decisões mais inteligentes.",
          },
          {
            icon: <Bell className="text-indigo-400" size={28} />,
            title: "Alertas por e-mail",
            desc: "Defina o preço ideal e seja notificado instantaneamente assim que o produto atingir seu alvo.",
          },
          {
            icon: <ShieldCheck className="text-violet-400" size={28} />,
            title: "Monitoramento 24/7",
            desc: "Nossos workers verificam os preços a cada 6 horas automaticamente, sem você precisar fazer nada.",
          },
        ].map((f) => (
          <div key={f.title} className="card p-6">
            <div className="mb-4">{f.icon}</div>
            <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">Como funciona</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { step: "01", label: "Crie sua conta gratuita" },
            { step: "02", label: "Cole a URL do produto" },
            { step: "03", label: "Defina o preço alvo" },
            { step: "04", label: "Receba o alerta!" },
          ].map((s, i) => (
            <div key={s.step} className="relative">
              <div className="card p-6 text-center">
                <div className="text-3xl font-black text-indigo-500 mb-3">{s.step}</div>
                <p className="text-slate-300 text-sm font-medium">{s.label}</p>
              </div>
              {i < 3 && (
                <div className="hidden md:block absolute top-1/2 -right-3 -translate-y-1/2 text-slate-600 z-10">
                  <ArrowRight size={20} />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-6 py-16 text-center">
        <div className="card p-12">
          <BarChart3 className="mx-auto text-indigo-400 mb-4" size={40} />
          <h2 className="text-3xl font-bold mb-4">Pronto para economizar?</h2>
          <p className="text-slate-400 mb-8">Cadastre-se gratuitamente e comece a monitorar agora.</p>
          <Link href="/register" className="btn-primary inline-flex items-center gap-2 text-base py-3 px-8">
            Começar agora <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8 text-center text-slate-600 text-sm">
        © {new Date().getFullYear()} RastreiaPreço. Feito com ♥ no Brasil.
      </footer>
    </main>
  );
}
