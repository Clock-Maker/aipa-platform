# AGENTS.md - AIPA Engineering Guide

## Product guardrails

- AIPA e uma plataforma de **decision support**.
- Nunca implementar controle autonomo de aeronave.
- Sempre manter mensagens claras de apoio assistivo e informacional.

## Technical stack and boundaries

- Frontend: Next.js App Router + TypeScript.
- Backend: Route Handlers (`/api/*`) + Zod.
- Data: Prisma + SQLite local (preparado para migracao futura a PostgreSQL).
- Auth/RBAC: JWT, papeis base (`ADMIN`, `ANALYST`) e permissoes por acao.

## Architectural conventions

- Regras de dominio e services em `src/lib`.
- Intelligence layer em `src/lib/intelligence`.
- Ingestion layer em `data/aviation` + `scripts/ingest-aviation-data.mjs`.
- Components reutilizaveis em `src/components/ui`.
- APIs devem usar helpers de sessao/permissao e tratamento padronizado de erro.

## Data ingestion conventions

- Manifest versionado: `data/aviation/manifest.v1.json`.
- Tipos de fonte aceitos nesta fase:
  - `EDITORIAL_MANUAL`
  - `STRUCTURED_DATASET`
  - `OPERATIONAL_RULESET`
  - `INCIDENT_CORPUS`
- Todo pacote deve declarar `provenance` e `version`.
- Quando os dados forem sinteticos, marcar explicitamente `DEMO_SYNTHETIC`.

## Quality gates

Toda alteracao relevante deve terminar com:

```powershell
npm.cmd run lint
npm.cmd run build
```

Quando houver mudanca de schema/dados:

```powershell
npm.cmd run db:push
npm.cmd run db:seed
npm.cmd run data:ingest
```

## Git checkpoints

- Criar checkpoint antes de mudancas grandes.
- Mensagens recomendadas:
  - `checkpoint: pre-<feature>`
  - `feat: <feature>`

## Current intelligence scope

- Busca inteligente de knowledge editorial/manual.
- Assistente com contexto de knowledge, incidentes, checklists, regras, datasets e corpus.
- Resposta com referencias internas, confianca e sinais de regra.

## Next recommended tracks

1. audit trail por entidade e por recomendacao do assistente;
2. RBAC configuravel por perfil no banco;
3. safety reasoning layer com rationale estruturado e guardrails;
4. testes automatizados (unit, integration, e2e).
