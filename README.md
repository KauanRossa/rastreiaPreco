# RastreiaPreço

Rastreador de preços com alertas por e-mail para produtos da Amazon Brasil e Mercado Livre.

## Stack

- Next.js 15 (App Router)
- PostgreSQL + Prisma
- BullMQ + Redis
- Resend (e-mail)
- NextAuth.js v5
- Tailwind CSS + Recharts

## Como rodar

### Pré-requisitos

- Node.js 20+
- Docker

### Instalação

```bash
npm install
cp .env.example .env
```

Preencha o `.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/rastreia_preco"
AUTH_SECRET=""
REDIS_URL="redis://localhost:6379"
RESEND_API_KEY=""
RESEND_FROM="RastreiaPreco <noreply@seudominio.com>"
```

### Subir banco e Redis

```bash
npm run infra:up
npm run db:push
```

### Rodar

```bash
# terminal 1
npm run dev

# terminal 2
npm run worker:dev
```

Abra http://localhost:3000

## Estrutura

```
src/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/
│   │   ├── products/
│   │   ├── alerts/
│   │   └── register/
│   ├── dashboard/
│   ├── login/
│   ├── register/
│   ├── layout.tsx
│   └── page.tsx
├── lib/
│   ├── prisma.ts
│   ├── queue.ts
│   ├── scraper.ts
│   ├── email.ts
│   └── schemas.ts
├── worker/
│   └── priceWorker.ts
└── auth.ts
prisma/
└── schema.prisma
```

## Comandos úteis

```bash
npm run db:studio
npm run db:migrate
npm run infra:down
```
