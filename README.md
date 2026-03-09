# AIPA - AI Pilot Assistance

AIPA (AI Pilot Assistance) e uma plataforma de apoio operacional e informacional para aviacao.

Importante: AIPA e um sistema de **decision support**. Ele **nao** controla aeronaves e **nao** substitui julgamento tecnico da tripulacao.

## Visao de Produto

- Dashboard operacional com score de prontidao.
- Assistente contextual com historico rastreavel.
- CRUD de checklists, ocorrencias, knowledge base e briefings/notes.
- Autenticacao local com sessao segura via cookie `httpOnly`.
- Persistencia local com SQLite + Prisma.
- Camada de inteligencia conectada a dados internos.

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
- `src/lib/intelligence`: recuperacao contextual, ranking, composicao de resposta assistiva.
- `prisma`: schema e seed.
- `data/aviation`: manifest e pacotes de dados para ingestao local.
- `scripts`: setup local, inicializacao de banco e ingestao.

## Separacao de Dominios de Conhecimento Aeronautico

AIPA separa as fontes em quatro camadas distintas:

1. **Knowledge base editorial/manual**
- Conteudo textual curado por produto/ops.
- Armazenamento: `KnowledgeEntry` (`knowledgeClass = EDITORIAL | MANUAL`).
- Uso: consulta contextual, referencia operacional e explicacao para assistente.

2. **Datasets estruturados**
- Registros tabulares/JSON por chave de dataset e `recordKey`.
- Armazenamento: `StructuredDatasetRecord` + catalogo `DataSourceCatalog`.
- Uso: sinais objetivos para restricoes, minima, parametros e comparativos.

3. **Regras operacionais**
- Regras acionaveis com trigger e recomendacao.
- Armazenamento: `OperationalRule`.
- Uso: gerar safety signals e preparar futura camada de reasoning/guardrails.

4. **Incident/occurrence corpora**
- Corpus historico de licoes e padroes de evento.
- Armazenamento: `OccurrenceCorpusEntry`.
- Uso: enriquecer resposta com licoes aprendidas e contexto de risco.

## Entidades de Dados (nova fase)

- `DataSourceCatalog`: catalogo de fontes importadas (tipo, versao, formato, checksum, proveniencia).
- `IngestionRun`: trilha de execucao de ingestao (pipeline, status, resumo, erro).
- `KnowledgeEntry` (expandido): `knowledgeClass`, `documentVersion`, `sourceCatalogId`.
- `StructuredDatasetRecord`: dados estruturados com `datasetKey`, `recordKey`, `payload`.
- `OperationalRule`: regras operacionais versionadas.
- `OccurrenceCorpusEntry`: entradas de corpus de ocorrencias para aprendizado operacional.

## Estrategia de Ingestao Local (v1)

### Formato e versionamento

- Manifest versionado: `data/aviation/manifest.v1.json`.
- Cada fonte define: `key`, `type`, `version`, `format`, `provenance`, `file`.
- `DataSourceCatalog` usa chave composta (`sourceKey`, `version`) para rastrear versoes.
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

Script principal:

- `scripts/ingest-aviation-data.mjs`

Comando:

```powershell
npm.cmd run data:ingest
```

## Dados Aeronauticos desta fase (importante)

Os arquivos em `data/aviation/*` sao **dados demonstrativos sinteticos e curados**, inspirados em padroes publicos do dominio aeronautico, para desenvolvimento local.

- Nao sao publicacao oficial de autoridade aeronautica.
- Nao devem ser usados em operacao real.

## Intelligence Layer (conexao implementada)

- Busca inteligente local por relevancia para knowledge base.
- Assistente contextual conectado a:
  - knowledge editorial/manual;
  - incidentes operacionais do produto;
  - checklists;
  - regras operacionais (`OperationalRule`);
  - datasets estruturados (`StructuredDatasetRecord`);
  - corpus de ocorrencias (`OccurrenceCorpusEntry`).
- Resposta inclui:
  - referencias internas clicaveis;
  - confianca (`LOW | MEDIUM | HIGH`);
  - safety signals por regra;
  - insights de datasets e corpus.

## Future Safety Reasoning Layer (preparado)

A modelagem atual habilita evolucao para:

- guardrails de politica por cenario;
- rationale estruturado por regra acionada;
- trilha de auditoria de recomendacoes;
- score explicavel de risco/contexto.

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

### Setup local executa

- `db:init`
- `db:seed`
- `data:ingest`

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
- `npm run db:init`: inicializa schema local.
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

- ingestao incremental com diff e soft-deprecate de versoes antigas;
- trilha de auditoria detalhada por entidade e recomendacao;
- RBAC configuravel por perfil no banco;
- migracao opcional para PostgreSQL quando houver necessidade de escala/concurrency;
- testes automatizados (unitarios, integracao e E2E).

## Posicionamento Final

AIPA e uma plataforma de inteligencia assistiva para apoio operacional.

- organiza informacao critica;
- melhora rastreabilidade e preparacao;
- apoia decisao humana sem automacao de controle de aeronave.
