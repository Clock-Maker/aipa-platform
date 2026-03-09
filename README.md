# AIPA - AI Pilot Assistance

AIPA (AI Pilot Assistance) e uma plataforma de apoio operacional e informacional para aviacao.

Importante: AIPA e um sistema de **decision support**. Ele **nao** controla aeronaves e **nao** substitui julgamento tecnico da tripulacao.

## Visao de Produto (MVP)

- Dashboard operacional com score de prontidao.
- Assistente contextual com historico rastreavel.
- CRUD completo de checklists, ocorrencias, knowledge base e briefings/notes.
- Autenticacao local com sessao segura via cookie `httpOnly`.
- Persistencia local com SQLite + Prisma.
- Base preparada para evolucao de integracoes e analytics.

## Stack

- Frontend: Next.js 14 (App Router), React 18, TypeScript.
- Backend: Route Handlers do Next.js (`/api/*`) + Zod.
- Dados: Prisma + SQLite local (`file:./dev.db`).
- Auth: JWT com `jose`.
- Estilo: CSS custom com linguagem visual tecnica/cockpit-inspired.

## Arquitetura

- `src/app`: paginas e APIs.
- `src/components`: layout, formularios, UI e modulos de produto.
- `src/lib`: dominio, validacoes, auth, autorizacao, contratos, utilitarios e services.
- `prisma`: schema e seed.
- `scripts`: setup local e inicializacao de banco.

Principios usados:

- tipagem forte e validacao na borda;
- separacao clara entre UI, regras e persistencia;
- componentes reutilizaveis para consistencia de UX;
- estrutura pronta para crescimento incremental.

## Decisoes Tecnicas Chave

- RBAC inicial por permissao com papeis `ADMIN` e `ANALYST`.
- Rotas protegidas por permissao (`requireApiPermission`) em vez de apenas autenticacao.
- Modelo de erro padronizado para API (`error` + `details` opcional).
- Hardening de erro interno: mensagens 500 genericas para evitar vazamento de detalhe tecnico.
- Paginacao padrao nas listagens principais (`page`, `limit`, `total`, `totalPages`).
- Servico dedicado para agregacao do dashboard (`src/lib/services/dashboard-service.ts`).
- Limite de tentativas de login em memoria por janela de tempo.

## Auditoria e Hardening (Deep Engineering Pass)

Melhorias implementadas nesta fase:

- Revisao de autenticacao e seguranca:
  - validacao de papel de usuario no JWT;
  - preparacao para segredo seguro em producao;
  - protecao de brute force no login (rate limit).
- Endurecimento de API:
  - padronizacao de autorizacao por permissao;
  - paginação em `checklists`, `incidents`, `knowledge` e `briefings`;
  - tratamento de erro contextual em todas as rotas criticas.
- RBAC tambem na interface:
  - base de contexto de auth no frontend (`AuthProvider`);
  - acoes destrutivas ocultas quando perfil nao possui permissao de delete.
- UX de confiabilidade:
  - banners de erro/sucesso reutilizaveis e acessiveis;
  - mensagens de erro vindas da API exibidas de forma consistente;
  - estados vazios, loading e feedback mais uniformes.
- Acessibilidade e navegacao:
  - `aria-current` em links ativos;
  - foco visivel em controles interativos.

## Como Rodar Localmente

### Requisitos

- Node.js 18+
- npm 9+

### Fluxo recomendado (PowerShell no Windows)

Se aparecer erro de `npm.ps1` bloqueado, use `npm.cmd`:

```powershell
npm.cmd install
npm.cmd run setup:local
npm.cmd run dev
```

Aplicacao: [http://localhost:3000](http://localhost:3000)

### Opcional: liberar scripts apenas para a sessao atual

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

### Fluxo alternativo (manual)

```bash
npm install
npm run db:init
npm run db:seed
npm run dev
```

### Credenciais demo

- Admin:
  - Email: `admin@aipa.local`
  - Senha: `AipaDemo@2026`
- Ops Analyst:
  - Email: `ops@aipa.local`
  - Senha: `AipaDemo@2026`

Observacao: o perfil `ANALYST` nao possui exclusao de registros nesta fase.

## Scripts

- `npm run dev`: ambiente de desenvolvimento.
- `npm run build`: build de producao.
- `npm run start`: start em modo producao.
- `npm run lint`: lint.
- `npm run clean:next`: limpa artefatos locais de build.
- `npm run db:init`: inicializa schema local.
- `npm run db:seed`: popula dados demo.
- `npm run setup:local`: setup local rapido (db:init + db:seed).
- `npm run db:push`: push do schema Prisma.
- `npm run db:studio`: Prisma Studio.

## Dados Demo (Portfolio)

O seed inclui dados operacionais mais realistas:

- checklists por fase (pre-flight, post-flight, emergency, maintenance, general);
- incidentes com severidades e status variados (incluindo cenario critico aberto);
- base tecnica com procedimentos, CRM, planejamento e engenharia;
- briefings/notas de janelas operacionais reais;
- historico de interacoes do assistente contextual.

## Validacao de Qualidade

Executado nesta fase:

```bash
npm run lint
npm run build
```

## Estrada de Evolucao

- trilha de auditoria detalhada por entidade;
- RBAC completo com escopos por modulo/acao e perfis customizados;
- integracao com fontes externas (meteo, NOTAM, OCC);
- assistente com RAG e contexto documental versionado;
- observabilidade tecnica (eventos, metricas e tracing);
- testes automatizados (unitarios, integracao e E2E).

## Posicionamento Final

AIPA e uma plataforma de inteligencia assistiva para apoio operacional.

- organiza informacao critica;
- melhora rastreabilidade e preparacao;
- apoia decisao humana sem automacao de controle de aeronave.
