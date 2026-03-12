# AIPA - AI Pilot Assistance

AIPA (AI Pilot Assistance) e uma plataforma de apoio operacional e informacional para aviacao.

Importante: AIPA e um sistema de **decision support**. Ele **nao** controla aeronaves e **nao** substitui o julgamento tecnico da tripulacao.

## Visao de Produto

- Dashboard operacional com score de prontidao.
- Assistente contextual com trilha rastreavel.
- CRUD de checklists, ocorrencias, knowledge base e briefings/notes.
- Autenticacao local com sessao segura via cookie `httpOnly`.
- Persistencia local com SQLite + Prisma.
- Camada de inteligencia com retrieval + safety reasoning explicavel.

## Stack

- Frontend: Next.js 14 (App Router), React 18, TypeScript.
- Backend: Route Handlers (`/api/*`) + Zod.
- Dados: Prisma + SQLite local (`file:./dev.db`).
- Auth: JWT com `jose`.
- Estilo: CSS custom com linguagem visual tecnica/cockpit-inspired.

## Arquitetura Atual

- `src/app`: paginas e APIs.
- `src/components`: layout, formularios, UI e modulos de produto.
- `src/lib`: dominio, validacoes, auth, autorizacao, contratos, utilitarios e services.
- `src/lib/intelligence`: retrieval, safety reasoning, presentation e auditoria.
- `prisma`: schema e seed.
- `data/aviation`: manifest e pacotes de dados para ingestao local.
- `scripts`: setup local, inicializacao de banco e ingestao.

### Safety Reasoning Layer v0

Fluxo implementado no assistente:

1. **Retrieval** (`src/lib/intelligence/retrieval.ts`)
- Busca contexto em knowledge, incidents, checklists, regras, datasets e corpus.
- Ranqueia relevancia e consolida referencias.

2. **Reasoning** (`src/lib/intelligence/safety-reasoning.ts`)
- Gera recomendacao estruturada com:
  - `answer`
  - `rationale`
  - `confidence`
  - `recommendationType`
  - `citations/references`
  - `guardrailsApplied`
- Sinaliza `insufficientEvidence` quando nao ha base suficiente.

3. **Presentation** (`src/lib/intelligence/presentation.ts`)
- Converte resultado estruturado em resposta textual orientada a decision support.

4. **Audit Trail** (`AssistantRecommendationAudit` + `src/lib/intelligence/audit.ts`)
- Registra cada recomendacao com rationale, guardrails, confianca, tipo e citacoes.
- Persistencia transacional junto com `AssistantInteraction` em `/api/assistant/messages`.

## Separacao de Dominios de Conhecimento Aeronautico

AIPA separa as fontes em quatro camadas distintas:

1. **Knowledge base editorial/manual**
- Conteudo textual curado por produto/ops.
- Armazenamento: `KnowledgeEntry` (`knowledgeClass = EDITORIAL | MANUAL`).

2. **Datasets estruturados**
- Registros tabulares/JSON por chave de dataset e `recordKey`.
- Armazenamento: `StructuredDatasetRecord` + `DataSourceCatalog`.

3. **Regras operacionais**
- Regras acionaveis com trigger e recomendacao.
- Armazenamento: `OperationalRule`.

4. **Incident/occurrence corpora**
- Corpus historico de licoes e padroes de evento.
- Armazenamento: `OccurrenceCorpusEntry`.

## Entidades de Dados

- `DataSourceCatalog`: catalogo de fontes importadas (tipo, versao, formato, checksum, proveniencia).
- `IngestionRun`: trilha de execucao de ingestao (pipeline, status, resumo, erro).
- `KnowledgeEntry`: base editorial/manual.
- `StructuredDatasetRecord`: dados estruturados por dataset.
- `OperationalRule`: regras operacionais versionadas.
- `OccurrenceCorpusEntry`: corpus de ocorrencias.
- `AssistantRecommendationAudit`: trilha minima de recomendacoes do assistente.

## Estrategia de Ingestao Local (v1)

### Formato e versionamento

- Manifest versionado: `data/aviation/manifest.v1.json`.
- Cada fonte define: `key`, `type`, `version`, `format`, `provenance`, `file`.
- `DataSourceCatalog` usa chave composta (`sourceKey`, `version`).
- `IngestionRun` registra sucesso/falha e resumo de quantidades importadas.

### Tipos aceitos nesta fase

- `EDITORIAL_MANUAL` (`knowledge/*.json`)
- `STRUCTURED_DATASET` (`datasets/*.json`)
- `OPERATIONAL_RULESET` (`rules/*.json`)
- `INCIDENT_CORPUS` (`corpora/*.json`)

### Pipeline

1. ler manifest;
2. registrar `IngestionRun` como `RUNNING`;
3. importar cada fonte por tipo;
4. atualizar `DataSourceCatalog.records` + `checksum`;
5. finalizar run como `SUCCESS` ou `FAILED`.

Comando:

```powershell
npm.cmd run data:ingest
```

## Dados Aeronauticos desta fase (importante)

## Dados aeronáuticos desta fase

A AIPA utiliza, nesta fase, **dados públicos do domínio aeronáutico**, incluindo referências e bases abertas consultadas em fontes como a **ANAC** e outros materiais públicos relevantes ao contexto da aviação.

Esses dados são utilizados para:
- estruturar contexto operacional
- apoiar experimentação de fluxos inteligentes
- testar componentes de análise, rastreabilidade e suporte à decisão
- desenvolver pipelines locais de tratamento e exploração de dados

**Importante**
- Os dados são de origem pública, mas podem passar por limpeza, organização e adaptação para uso no projeto.
- O uso dessas bases no repositório não representa homologação para operação real.
- Qualquer aplicação em contexto operacional exigiria validação técnica, regulatória e de segurança apropriada.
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

### O que `setup:local` faz

- sincroniza schema com `db:init` (internamente executa `prisma db push`)
- popula dados base (`db:seed`)
- executa ingestao local (`data:ingest`)

### Credenciais demo

- Admin: `admin@aipa.local` / `AipaDemo@2026`
- Ops Analyst: `ops@aipa.local` / `AipaDemo@2026`

Observacao: o perfil `ANALYST` nao possui exclusao de registros nesta fase.

## Scripts

- `npm run dev`: ambiente de desenvolvimento.
- `npm run build`: build de producao.
- `npm run start`: start em modo producao.
- `npm run lint`: lint.
- `npm run clean:next`: limpa artefatos locais de build.
- `npm run db:init`: sincroniza schema local com Prisma.
- `npm run db:seed`: popula dados base do produto.
- `npm run data:ingest`: importa pacote aeronautico local versionado.
- `npm run setup:local`: setup local completo (`db:init + db:seed + data:ingest`).
- `npm run db:push`: push do schema Prisma.
- `npm run db:studio`: Prisma Studio.

## Validacao de Qualidade

Executado nesta fase:

```bash
npm run lint
npm run build
```

## Estrada de Evolucao

- safety reasoning v1 com politicas por cenario e score explicavel por regra;
- trilha de auditoria expandida por entidade e por mudanca de status;
- RBAC configuravel por perfil no banco;
- migracao opcional para PostgreSQL quando houver necessidade de escala/concurrency;
- testes automatizados (unitarios, integracao e E2E).

## Posicionamento Final

AIPA e uma plataforma de inteligencia assistiva para apoio operacional.

- organiza informacao critica;
- melhora rastreabilidade e preparacao;
- apoia decisao humana sem automacao de controle de aeronave.
