# AIPA Plan - Maturity Roadmap

## Objective

Evoluir o AIPA para uma plataforma de intelligence assistiva robusta, mantendo o posicionamento de decision support.

## Milestone M0 - Baseline and Checkpoint

Status: completed

Acceptance criteria:

- arquitetura auditada;
- checkpoint Git antes das mudancas grandes.

Validation:

```powershell
"C:\Program Files\Git\cmd\git.exe" log --oneline -n 5
```

## Milestone M1 - Product Hardening

Status: completed

Acceptance criteria:

- RBAC base consistente em API/UI;
- erros e feedbacks padronizados;
- paginacao principal ativa.

Validation:

```powershell
npm.cmd run lint
npm.cmd run build
```

## Milestone M2 - Intelligence Layer v1

Status: completed

Scope:

- busca inteligente de knowledge base;
- assistente conectado a dados reais internos.

Acceptance criteria:

- endpoint de busca inteligente funcionando;
- assistente com referencias internas e confianca.

Validation:

```powershell
npm.cmd run lint
npm.cmd run build
```

## Milestone M3 - Aviation Ingestion Layer v1

Status: completed

Scope:

- estrategia de ingestao local versionada por manifest;
- separacao explicita de editorial/manual, datasets, regras e corpus;
- entidades de catalogo e trilha de ingestao.

Acceptance criteria:

- schema com entidades de ingestao e dominio aeronautico;
- script `data:ingest` funcional;
- `setup:local` incorporando ingestao;
- dados demonstrativos realistas carregados localmente.

Validation:

```powershell
npm.cmd run db:push
npm.cmd run db:seed
npm.cmd run data:ingest
npm.cmd run setup:local
npm.cmd run lint
npm.cmd run build
```

## Milestone M4 - Safety Reasoning Layer v0

Status: completed

Scope:

- separacao clara de retrieval, reasoning e presentation;
- recomendacao estruturada com explicabilidade minima;
- trilha de auditoria por recomendacao do assistente.

Acceptance criteria:

- resposta estruturada com `answer`, `rationale`, `confidence`, `recommendationType`, `citations/references` e `guardrailsApplied`;
- sinalizacao explicita de `insufficientEvidence`;
- persistencia de `AssistantRecommendationAudit` em transacao com `AssistantInteraction`;
- historico do assistente exibindo rationale e guardrails.

Validation:

```powershell
npm.cmd run db:push
npm.cmd run db:seed
npm.cmd run data:ingest
npm.cmd run lint
npm.cmd run build
```

Manual checks:

1. acessar `/assistant` e enviar consulta com contexto rico;
2. validar badges de confianca/tipo de recomendacao e lista de guardrails;
3. enviar consulta vaga e validar mensagem de base insuficiente.

## Milestone M5 - Safety Reasoning Layer v1

Status: pending

Scope sugerido:

- politicas por fase de voo e categoria de evento;
- score explicavel por regra e por fonte;
- testes automatizados de guardrails.

Acceptance criteria:

- pacotes de politica versionados por dominio;
- regressao automatizada para casos criticos;
- rastreabilidade de mudanca de recomendacao entre versoes.

Validation:

```powershell
npm.cmd run lint
npm.cmd run build
```