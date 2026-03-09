# AGENTS.md - AIPA Engineering Guide

## Product guardrails

- AIPA e uma plataforma de **decision support**.
- Nunca implementar controle autonomo de aeronave.
- Sempre manter mensagens claras de apoio assistivo e informacional.
- Em respostas do assistente, explicitar limites de confianca e base de evidencia.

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

## Intelligence conventions

Separar em tres partes:

1. `retrieval.ts`
- Busca e ranking de contexto interno.
- Nao decide acao operacional final.

2. `safety-reasoning.ts`
- Define recomendacao estruturada e guardrails.
- Deve preencher `rationale`, `confidence`, `recommendationType`, `guardrailsApplied`.
- Deve marcar `insufficientEvidence` quando a base for fraca.

3. `presentation.ts`
- Converte recomendacao em resposta textual.
- Deve reforcar o limite de decision support.

## Audit trail conventions

- Toda resposta do assistente deve gerar registro em `AssistantRecommendationAudit`.
- Persistir em transacao junto com `AssistantInteraction`.
- Campos minimos obrigatorios:
  - question/context
  - answer
  - rationale
  - confidence
  - recommendationType
  - citations
  - guardrailsApplied
  - insufficientEvidence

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

## Next recommended tracks

1. safety reasoning v1 com politicas especificas por fase de voo;
2. trilha de auditoria com diffs de recomendacao por iteracao;
3. RBAC configuravel por banco;
4. testes automatizados (unit, integration, e2e).