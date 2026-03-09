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

## Arquitetura Atual

- `src/app`: paginas e APIs.
- `src/components`: layout, formularios, UI e modulos de produto.
- `src/lib`: dominio, validacoes, auth, autorizacao, contratos, utilitarios e services.
- `src/lib/intelligence`: camada de recuperacao e ranking contextual.
- `prisma`: schema e seed.
- `scripts`: setup local e inicializacao de banco.

Principios usados:

- tipagem forte e validacao na borda;
- separacao clara entre UI, regras e persistencia;
- componentes reutilizaveis para consistencia de UX;
- estrutura pronta para crescimento incremental.

## Arquitetura Incremental de Maturidade

### 1) Product Hardening (estado atual)

- RBAC base por permissao com papeis `ADMIN` e `ANALYST`.
- API protegida por permissao (`requireApiPermission`).
- Erros padronizados (`error` + `details`) e 500 sem leak tecnico.
- Paginacao em listagens principais.
- Rate limit de login em memoria.

### 2) Intelligence Layer (estado atual + nova fase)

- Busca inteligente da knowledge base com ranking por relevancia e termos expandidos.
- Assistente conectado a dados reais (knowledge + incidentes + checklists).
- Respostas com referencias internas clicaveis e nivel de confianca.
- Mantido posicionamento de apoio operacional (sem automacao de controle).

### 3) Future Safety Reasoning Layer (proxima fase)

- explicabilidade formal de recomendacoes (rationale estruturado);
- guardrails de politica operacional por cenario;
- trilha de decisao/auditoria por recomendacao;
- avaliacao de risco por contexto operacional (sem executar acoes autonomas).

## Intelligence Layer v1 (implementado)

Feature de maior alavancagem escolhida: **busca inteligente na knowledge base + assistente conectado a dados reais**.

Motivacao:

- alto valor percebido no produto;
- baixo risco arquitetural (usa stack atual);
- base direta para evolucao futura (RAG, safety reasoning, explainability).

Principais entregas:

- novo endpoint: `GET /api/intelligence/knowledge-search?q=...&limit=...`;
- novo modulo de inteligencia em `src/lib/intelligence/*`;
- assistente agora usa recuperacao contextual para responder;
- knowledge base ganhou painel de busca inteligente por relevancia.

## Decisoes Tecnicas Chave

- Recuperacao hibrida local (tokenizacao, expansao de termos, ranking em memoria).
- Sem dependencia de servicos pagos/externos na fase atual.
- Contratos tipados para referencias e resultados de inteligencia.
- Fallback seguro para resposta assistiva quando nao ha contexto relevante.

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
- migracao opcional de SQLite para PostgreSQL quando houver multi-tenant/concurrency maior;
- assistente com RAG e contexto documental versionado;
- observabilidade tecnica (eventos, metricas e tracing);
- testes automatizados (unitarios, integracao e E2E).

## Posicionamento Final

AIPA e uma plataforma de inteligencia assistiva para apoio operacional.

- organiza informacao critica;
- melhora rastreabilidade e preparacao;
- apoia decisao humana sem automacao de controle de aeronave.
