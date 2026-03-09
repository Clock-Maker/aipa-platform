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
- Components reutilizaveis em `src/components/ui`.
- APIs devem usar helpers de sessao/permissao e tratamento padronizado de erro.

## Quality gates

Toda alteracao relevante deve terminar com:

```powershell
npm.cmd run lint
npm.cmd run build
```

## Git checkpoints

- Criar checkpoint antes de mudancas grandes.
- Mensagens recomendadas:
  - `checkpoint: pre-<feature>`
  - `feat: <feature>`

## Current intelligence layer

- Busca inteligente da knowledge base por relevancia local.
- Assistente conectado a knowledge, incidents e checklists.
- Resposta com referencias internas e confianca.

## Next recommended tracks

1. audit trail por entidade e por recomendacao do assistente;
2. RBAC configuravel por perfil no banco;
3. safety reasoning layer com rationale estruturado e guardrails;
4. testes automatizados (unit, integration, e2e).
