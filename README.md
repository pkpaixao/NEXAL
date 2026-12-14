# NEXAL · MVP

Hub onde negócios locais se cadastram e passam a aparecer, em anúncios no Instagram, Facebook e Google, para quem já tem interesse no que eles vendem, perto de onde estão. Este repositório é a fase 1 do [escopo do MVP](https://claude.ai/artifact/D2d6p4VP3m9NNx2zEe9i3T).

## O que já funciona

| Área | O que faz |
| --- | --- |
| Landing (`/`) | Proposta, como funciona e planos Gold, Platinum e Diamond com preço por nicho |
| Cadastro (`/cadastro`) | Dono, negócio, nicho, área de atuação (raio só para alimentação; bairro, cidade ou região para os demais), plano desejado. Começa o teste grátis de 7 dias no Gold |
| Contas de anúncio (`/painel/conectar`) | Conexão da conta do Meta por login oficial (hoje simulado) |
| Campanhas (`/painel/campanhas`) | Campanha montada pelo nicho, área e verba; publicar, pausar e retomar; limite de campanhas por plano |
| Painel do cliente (`/painel`) | Ao vivo: a tela se atualiza sozinha a cada 30 segundos e mostra "hoje até agora". Alcance, cliques, custo por clique, conversas, cliques por dia e por bairro, 7 ou 30 dias, comparação com o período anterior |
| Plano e cobrança (`/painel/plano`) | Assinatura por Pix ou cartão, faturas, troca de plano e cancelamento |
| Painel administrativo (`/admin`) | Visão de todos os clientes ao vivo: MRR, mídia, margem, hoje até agora, cliques por dia da rede e lista do que precisa de atenção (teste acabando, fatura em aberto, pagante sem campanha) |
| Clientes (`/admin/clientes`) | Busca por negócio, dono, e-mail ou cidade e filtro por situação |
| Cliente (`/admin/clientes/[id]`) | Tudo de um cliente: cadastro, assinatura, o mesmo painel que ele vê, campanhas e faturas. Ações: pausar e retomar campanha, buscar métricas agora, marcar fatura como paga, estender teste, cancelar e reativar |

## O que é simulado (e como trocar)

As APIs do Meta e do Google e o gateway de pagamento ainda não estão liberados, então ficam atrás de interfaces com uma implementação simulada. As telas e os serviços não sabem qual está ligada.

- **Anúncios**: `src/lib/integrations/ads/types.ts` define o contrato. `simulated.ts` gera métricas determinísticas e realistas por nicho. `meta-graph.ts` já tem o fluxo da Marketing API (OAuth, campanha → conjunto → criativo → anúncio, insights), **ainda não testado** contra a API. Para ligar: `ADS_PROVIDER=meta` e as variáveis `META_*` do `.env.example`; os `TODO` de `src/lib/integrations/ads/index.ts` (cofre de tokens e página do Facebook) precisam ser resolvidos antes.
- **Pagamentos**: `src/lib/integrations/payments/types.ts`. A implementação real (Asaas ou Pagar.me) entra em `getPaymentGateway()`. No modo simulado o cartão aprova na hora e o Pix tem um botão "Simular pagamento".
- **Modelo de cobrança**: `src/lib/domain/pricing.ts`. `NEXAL_BILLING_MODEL=MONTHLY_PLUS_MEDIA` (padrão: mensalidade + verba paga pelo cliente direto ao Meta/Google) ou `ALL_INCLUSIVE` (preço único com mídia). Tudo que mostra ou cobra preço passa por `quote()`. A landing é estática, então mudar o modelo pede um novo build.

## Rodar localmente

Precisa de Node 22 e Docker (para o Postgres).

```bash
npm install
cp .env.example .env          # troque SESSION_SECRET por um valor aleatório
docker compose up -d          # Postgres local na porta 5432
npx prisma migrate dev        # cria as tabelas
npm run db:seed               # dados de demonstração
npm run dev                   # http://localhost:3000
```

Logins de demonstração (senha `nexal1234`, ou a de `ADMIN_PASSWORD`/`DEMO_PASSWORD`):

- `admin@nexal.local` · painel administrativo
- `hamburgueria@demo.nexal` · Platinum, 45 dias de histórico
- `clinica@demo.nexal` · Gold, saúde e estética
- `barbearia@demo.nexal` · em teste grátis

## Publicar o ambiente de testes (Vercel + Neon)

Leva uns 10 minutos e não precisa de cartão nos planos gratuitos.

1. Entre em [vercel.com](https://vercel.com) com a sua conta do GitHub.
2. **Add New → Project**, escolha o repositório `NEXAL` e clique em **Import**. Não faça o deploy ainda.
3. Em **Storage**, crie um banco **Neon (Postgres)** e conecte ao projeto. Ele preenche `DATABASE_URL` e `DATABASE_URL_UNPOOLED` sozinho.
4. Em **Settings → Environment Variables**, adicione:

   | Variável | Valor |
   | --- | --- |
   | `SESSION_SECRET` | um texto aleatório com 32+ caracteres (`openssl rand -base64 32`) |
   | `CRON_SECRET` | outro texto aleatório |
   | `ADMIN_EMAIL` | o e-mail que você vai usar como administrador |
   | `ADMIN_PASSWORD` | a senha do administrador |
   | `DEMO_PASSWORD` | senha dos clientes de demonstração |
   | `SEED_DEMO_DATA` | `true` para ter os clientes de demonstração |

5. **Deploy**. O build (`npm run vercel-build`) cria as tabelas, gera os dados de demonstração se `SEED_DEMO_DATA=true` e publica. O link fica em `https://<projeto>.vercel.app`.

Cada push no branch principal publica de novo; cada pull request ganha um link de prévia próprio. Com `SEED_DEMO_DATA=true`, os clientes de demonstração são recriados a cada deploy (o admin e os cadastros reais ficam).

## Comandos

| Comando | Para quê |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes (preço por nicho, áreas, simulação de anúncios, montagem de campanha) |
| `npm run typecheck` / `npm run lint` | Tipos e lint |
| `npm run build` | Build de produção |
| `npm run db:reset` | Apaga o banco e recria com os dados de demonstração |

## Stack

Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 4, Prisma 7 com PostgreSQL. Sessão em cookie assinado (JWT com `jose`) e senha com `bcryptjs`.

## Estrutura

```
src/
  app/                    telas e rotas (landing, cadastro, entrar, painel, admin, api)
  components/             logo e componentes visuais
  lib/
    domain/               planos, nichos, preço e modelo de cobrança (sem banco)
    integrations/ads      contrato de anúncios + Meta simulado + Meta real
    integrations/payments contrato de pagamento + gateway simulado
    services/             cadastro, campanhas, métricas, cobrança, painel interno
prisma/                   esquema, migrações e dados de demonstração
tests/                    testes com Vitest
```

## Métricas

As métricas são lidas da plataforma quando um painel abre ou se atualiza, se a última leitura tiver mais de 5 minutos (a Meta atualiza os números a cada ~15 minutos). Também há o endpoint `GET /api/cron/sync-metrics` com `Authorization: Bearer $CRON_SECRET`, para rodar de hora em hora.

## Próximos passos

1. Geocodificar o endereço no cadastro (lat/lng para o raio real no Meta).
2. Ligar a Marketing API com o app aprovado e validar no ambiente de testes da Meta.
3. Gateway real (Asaas ou Pagar.me) com webhook de pagamento e cobrança recorrente.
4. Upload de fotos e aprovação dos criativos pelo cliente.
5. Fase 1.5: Google Ads e anúncio de clique para WhatsApp com bot de cupom.
