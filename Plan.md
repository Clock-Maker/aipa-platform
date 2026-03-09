# AIPA Plan - Next Maturity Phase

## Objective

Evoluir o AIPA para uma base de "Intelligence Layer" sem sair do posicionamento de decision support.

## Milestone M0 - Baseline and Checkpoint

Status: completed

Acceptance criteria:

- repositorio auditado e arquitetura atual mapeada;
- checkpoint Git criado antes de mudancas grandes.

Validation commands:

```powershell
"C:\Program Files\Git\cmd\git.exe" log --oneline -n 3
```

## Milestone M1 - Product Hardening

Status: completed

Acceptance criteria:

- RBAC por permissao consistente em API e UI;
- erros e feedbacks padronizados;
- paginacao nas listagens principais;
- lint e build verdes.

Validation commands:

```powershell
npm.cmd run lint
npm.cmd run build
```

## Milestone M2 - Intelligence Layer v1

Status: completed

Scope:

- busca inteligente da knowledge base por relevancia;
- assistente conectado a dados reais (knowledge, incidentes, checklists);
- referencias internas exibidas na resposta.

Acceptance criteria:

- endpoint de busca inteligente funcionando com validacao de parametros;
- assistente retorna resposta com referencias quando houver contexto;
- sem regressao de UX nos modulos existentes;
- lint e build verdes.

Validation commands:

```powershell
npm.cmd run lint
npm.cmd run build
```

Manual checks:

1. acessar `/knowledge` e usar "Busca Inteligente" com query de 3+ caracteres;
2. acessar `/assistant`, enviar pergunta operacional e verificar fontes internas na resposta;
3. validar que o texto continua explicitamente assistivo (sem automacao de controle).

## Milestone M3 - Safety Reasoning Prep (next)

Status: pending

Scope sugerido:

- rationale estruturado por recomendacao;
- politica/guardrails por tipo de consulta;
- trilha de auditoria para recomendacoes emitidas.

Acceptance criteria:

- cada resposta com rationale estruturado e score de confianca explicado;
- logs de recomendacao com fonte e timestamp;
- testes de regressao dos guardrails.

Validation commands:

```powershell
npm.cmd run lint
npm.cmd run build
```
