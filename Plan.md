# AIPA Plan - Maturity Roadmap

## Objective

Evoluir o AIPA para uma base de Intelligence Layer robusta, mantendo o posicionamento de decision support.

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

Manual checks:

1. acessar `/knowledge` e executar "Busca Inteligente";
2. acessar `/assistant` e validar respostas com sinais de regra/datasets/corpus;
3. confirmar mensagens de decision support.

## Milestone M4 - Future Safety Reasoning Layer

Status: pending

Scope sugerido:

- rationale estruturado por recomendacao;
- guardrails por tipo de consulta operacional;
- trilha de auditoria por resposta do assistente.

Acceptance criteria:

- recomendacoes com explicabilidade por regra/sinal;
- logs rastreaveis de recomendacao e contexto;
- testes de regressao dos guardrails.

Validation:

```powershell
npm.cmd run lint
npm.cmd run build
```
