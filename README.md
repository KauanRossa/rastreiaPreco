# RastreiaPreço 🏷️

Rastreador de preços com alertas por e-mail para produtos da **Amazon Brasil** e **Mercado Livre**.

## Funcionalidades

- 🔍 **Monitoramento automático** a cada 6 horas via BullMQ + Redis
- 📊 **Gráfico de histórico** de preços com Recharts
- 🔔 **Alertas por e-mail** via Resend quando o preço cai abaixo do alvo
- 🔐 **Autenticação** com credenciais, Google e GitHub (NextAuth.js v5)
- 🐘 **Banco PostgreSQL** via Prisma ORM
- 🌙 **UI dark** moderna com Tailwind CSS

---

## Tech Stack

| Camada | Tecnologia |
|--------|-----------|
| Framework | Next.js 15 (App Router) |
| Banco de dados | PostgreSQL + Prisma |
| Filas | BullMQ + Redis |
| E-mail | Resend |
| Auth | NextAuth.js v5 |
| UI | Tailwind CSS + Recharts + Lucide |
| Scraping | Axios + Cheerio + ML API pública |

---

## Primeiros passos

### 1. Pré-requisitos

- Node.js 20+
- Docker (para PostgreSQL + Redis)

### 2. Instalação

```bash
# Clone ou abra a pasta
npm install

# Copia o arquivo de variáveis de ambiente
cp .env.example .env
```

### 3. Configurar `.env`

Edite o `.env` com suas chaves:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/rastreia_preco"
AUTH_SECRET="gere-uma-chave-forte"   # openssl rand -base64 32
REDIS_URL="redis://localhost:6379"
RESEND_API_KEY="re_xxxx"             # https://resend.com
RESEND_FROM="RastreiaPreco <noreply@seudominio.com>"
```

### 4. Subir infraestrutura + migrar banco

```bash
# Sobe PostgreSQL e Redis via Docker
npm run infra:up

# Aguarda a inicialização e aplica o schema
npm run db:push
```

### 5. Rodar o projeto

Abra **dois terminais**:

```bash
# Terminal 1 — Next.js
npm run dev

# Terminal 2 — Worker de preços
npm run worker:dev
```

Acesse: [http://localhost:3000](http://localhost:3000)

---

## Estrutura do projeto

```
src/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/   # NextAuth handlers
│   │   ├── products/             # CRUD de produtos
│   │   │   └── [id]/check/       # Forçar verificação
│   │   ├── alerts/               # CRUD de alertas
│   │   └── register/             # Cadastro de usuário
│   ├── dashboard/                # Dashboard (server + client)
│   ├── login/
│   ├── register/
│   ├── layout.tsx
│   └── page.tsx                  # Landing page
├── lib/
│   ├── prisma.ts                 # Prisma client
│   ├── queue.ts                  # BullMQ queues
│   ├── scraper.ts                # Amazon + ML scraper
│   ├── email.ts                  # Templates Resend
│   └── schemas.ts                # Validação Zod
├── worker/
│   └── priceWorker.ts            # Worker BullMQ
├── auth.ts                       # Configuração NextAuth
└── middleware.ts                 # Proteção de rotas
prisma/
└── schema.prisma
docker-compose.yml
Dockerfile.worker
```

---

## Comandos úteis

```bash
npm run db:studio      # Interface visual do banco (Prisma Studio)
npm run db:migrate     # Cria nova migration
npm run infra:down     # Para os containers Docker
```

## Produção (deploy)

1. Use [Neon](https://neon.tech) ou [Supabase](https://supabase.com) para o PostgreSQL
2. Use [Upstash Redis](https://upstash.com) para o Redis
3. Deploy o Next.js na [Vercel](https://vercel.com)
4. Deploy o worker em um servidor separado (Railway, Render, etc.)
5. Configure as variáveis de ambiente na plataforma escolhida
