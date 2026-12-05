# ClickGuard

Sistema privado para registrar, verificar, comunicar e acompanhar o uso não autorizado de fotografias esportivas.

> **Status: Etapa 1 (MVP) concluída.** Painel, pessoas, eventos, acervo de fotografias, ocorrências com fluxo de status revisado por humano, evidências com upload privado, histórico e auditoria.
> Notificações por e-mail (Resend), Prevenção e Relatórios entram na Etapa 2. Esses itens aparecem no menu marcados como "Etapa 2" e não têm link.

App web com cara de app: menu lateral no computador, barra de abas inferior com botão "+" no celular, instalável na tela inicial (PWA).

## Stack

| Camada | Escolha |
|---|---|
| Frontend | Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4 |
| Backend | Server Actions + serviços em `src/services` (Data Access Layer) |
| Banco | PostgreSQL / Supabase com Row Level Security em todas as tabelas |
| Auth | Supabase Auth (e-mail e senha) |
| Arquivos | Supabase Storage: buckets **privados**, URLs assinadas de 5 minutos |
| Deploy | Vercel |
| E-mail (Etapa 2) | Resend |

A arquitetura completa (decisões, modelo relacional, fluxos e riscos) está em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).

## Rodar localmente

Requisitos: Node 20+ e Docker.

```bash
npm install
```

```bash
npx supabase start
```

Copie `.env.example` para `.env.local` e preencha com a `API_URL` e a `PUBLISHABLE_KEY` exibidas pelo `supabase start`.

```bash
npm run dev
```

Crie seu usuário no Supabase Studio local (Authentication → Add user). Ao ser criado, o usuário recebe automaticamente um estúdio próprio e os três modelos de e-mail padrão.

## Colocar no ar (Supabase + Vercel)

1. Crie um projeto no Supabase e aplique a migração:
   ```bash
   npx supabase link --project-ref SEU_PROJECT_REF
   ```
   ```bash
   npx supabase db push
   ```
2. Em **Authentication → Sign In / Providers**, desative "Allow new users to sign up". As contas são criadas pelo administrador.
3. Crie seu usuário em **Authentication → Users → Add user**.
4. Na Vercel, importe o repositório e configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Ative backups no Supabase (o plano Pro inclui backups diários e PITR opcional).

Nenhuma chave secreta (service role) é usada pela aplicação.

## Estrutura

```
supabase/migrations/   esquema, RLS, funções, triggers de auditoria, buckets e políticas de storage
src/proxy.ts           renova a sessão e protege rotas (Next 16: "proxy" substitui "middleware")
src/lib/               auth (DAL), cliente Supabase, validação (zod), rótulos, formatação, arquivos
src/services/          consultas por domínio (somente servidor)
src/actions/           Server Actions (mutações): validam, autorizam e chamam o banco
src/components/        UI (primitivos, formulários, gráficos, navegação)
src/app/(app)/         telas autenticadas
src/app/login/         login
```
