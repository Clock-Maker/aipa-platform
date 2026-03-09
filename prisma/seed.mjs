import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${key}`;
}

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function main() {
  await prisma.assistantRecommendationAudit.deleteMany();
  await prisma.assistantInteraction.deleteMany();
  await prisma.briefingNote.deleteMany();
  await prisma.occurrenceCorpusEntry.deleteMany();
  await prisma.operationalRule.deleteMany();
  await prisma.structuredDatasetRecord.deleteMany();
  await prisma.ingestionRun.deleteMany();
  await prisma.knowledgeEntry.deleteMany();
  await prisma.dataSourceCatalog.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.checklistItem.deleteMany();
  await prisma.checklist.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      name: "AIPA Admin",
      email: "admin@aipa.local",
      role: "ADMIN",
      passwordHash: hashPassword("AipaDemo@2026"),
    },
  });

  const dutyOfficer = await prisma.user.create({
    data: {
      name: "Ops Duty Officer",
      email: "ops@aipa.local",
      role: "ANALYST",
      passwordHash: hashPassword("AipaDemo@2026"),
    },
  });

  const checklistData = [
    {
      title: "Pre-Flight Walkaround A320 Family",
      category: "PRE_FLIGHT",
      description: "Inspecao externa e verificacoes obrigatorias antes de liberar taxi.",
      items: [
        "Conferir drenos e quantidade de combustivel por tanque",
        "Inspecionar pneus, freios e pinos de seguranca",
        "Validar integridade de superficies de comando",
        "Checar intake/exhaust para FOD e obstrucoes",
        "Confirmar portas, paineis e travamentos",
      ],
    },
    {
      title: "Post-Flight Secure and Handover",
      category: "POST_FLIGHT",
      description: "Encerramento da perna, registros e entrega tecnica para proxima equipe.",
      items: [
        "Registrar horas, ciclos e observacoes de voo",
        "Executar shutdown e checklist de seguranca",
        "Atualizar logbook com discrepancias encontradas",
        "Confirmar status de MEL/CDL aplicavel",
      ],
    },
    {
      title: "Smoke or Fire Initial Actions",
      category: "EMERGENCY",
      description: "Acoes iniciais para evento de fumaca/fogo com foco em contencao e decisao.",
      items: [
        "Aplicar memory items conforme QRH",
        "Estabelecer funcoes PF/PM e comunicacao interna",
        "Declarar PAN/MAYDAY conforme gravidade",
        "Avaliar necessidade de desvio imediato",
        "Preparar cabine para pouso prioritario",
      ],
    },
    {
      title: "Line Maintenance Dispatch Readiness",
      category: "MAINTENANCE",
      description: "Checklist de manutencao de linha para aeronave apta a proxima partida.",
      items: [
        "Conferir niveis de oleo e fluidos hidraulicos",
        "Inspecionar desgaste de pastilhas de freio",
        "Verificar mensagens ECAM/EICAS pendentes",
        "Atualizar release tecnico no sistema",
      ],
    },
    {
      title: "Turnaround Coordination",
      category: "GENERAL",
      description: "Coordenacao entre cockpit, solo e despacho em janela curta de solo.",
      items: [
        "Alinhar horario alvo de off-block com OCC",
        "Validar carga, balanceamento e fuel uplift",
        "Confirmar status de catering e limpeza",
        "Revisar NOTAMs relevantes para o proximo setor",
      ],
    },
  ];

  const createdChecklists = [];
  for (const checklist of checklistData) {
    const created = await prisma.checklist.create({
      data: {
        title: checklist.title,
        category: checklist.category,
        description: checklist.description,
      },
    });

    createdChecklists.push({ ...created, items: checklist.items });
  }

  for (const checklist of createdChecklists) {
    await prisma.checklistItem.createMany({
      data: checklist.items.map((label, index) => ({
        checklistId: checklist.id,
        label,
        sortOrder: index + 1,
        isCompleted: index < 2,
        note: index === 0 ? "Verificacao registrada na inspecao inicial" : null,
      })),
    });
  }

  await prisma.incident.createMany({
    data: [
      {
        title: "Oscilacao de EGT em subida inicial",
        category: "Engine Monitoring",
        description:
          "Motor #2 apresentou oscilacao intermitente de EGT durante climb. Parametros permaneceram dentro de limite operacional.",
        severity: "MEDIUM",
        occurredAt: hoursAgo(18),
        status: "INVESTIGATING",
        observations: "Solicitada revisao de tendencia e comparativo dos ultimos 12 ciclos.",
      },
      {
        title: "Pushback atrasado por indisponibilidade de towbar",
        category: "Ground Operations",
        description:
          "Atraso de 21 minutos na saida devido atraso no equipamento de pushback no gate remoto.",
        severity: "LOW",
        occurredAt: daysAgo(2),
        status: "RESOLVED",
        observations: "OCC realocou recurso e criou redundancia para janela critica de pico.",
      },
      {
        title: "Door service indication intermitente apos decolagem",
        category: "Cabin / Structure",
        description:
          "Indicacao intermitente de porta de servico em climb. Sem indicio visual de despressurizacao.",
        severity: "HIGH",
        occurredAt: hoursAgo(30),
        status: "OPEN",
        observations: "Aeronave direcionada para inspecao detalhada no pouso.",
      },
      {
        title: "Perda momentanea de datalink ACARS",
        category: "Avionics",
        description:
          "Link ACARS indisponivel por 7 minutos durante cruzeiro, com retorno automatico sem intervencao.",
        severity: "MEDIUM",
        occurredAt: daysAgo(1),
        status: "RESOLVED",
        observations: "Evento sem impacto operacional. Mantida observacao em voos subsequentes.",
      },
      {
        title: "FOD detectado proximo ao eixo de taxiway",
        category: "Airport Safety",
        description:
          "Equipe de solo reportou fragmento metalico proximo ao eixo de taxi. Area isolada ate limpeza completa.",
        severity: "HIGH",
        occurredAt: hoursAgo(9),
        status: "INVESTIGATING",
        observations: "Coordenacao com administracao aeroportuaria para auditoria de varredura.",
      },
      {
        title: "Smoke smell reportado na cabine durante descida",
        category: "Cabin Safety",
        description:
          "Odor de fumaca percebido na cabine por curto periodo. Procedimentos QRH iniciados preventivamente.",
        severity: "CRITICAL",
        occurredAt: hoursAgo(5),
        status: "OPEN",
        observations: "Tripulacao realizou pouso prioritario e aeronave permanece bloqueada para analise tecnica.",
      },
    ],
  });

  await prisma.knowledgeEntry.createMany({
    data: [
      {
        title: "Departure Briefing Structure - Low Ceiling Ops",
        category: "Procedures",
        tags: "briefing,ifR,low-ceiling,crm",
        content:
          "Estrutura recomendada para briefing em teto baixo: minima operacional, estrategia de alternado, gatilhos de continuidade e plano de retorno.",
        reference: "SOP OPS-12",
      },
      {
        title: "Alternate Selection Matrix",
        category: "Planning",
        tags: "dispatch,alternate,fuel,weather",
        content:
          "Matriz para selecao de alternados considerando meteo TAF/METAR, disponibilidade de aproximacoes e margem de combustivel em contingencia.",
        reference: "Dispatch Manual Rev 5",
      },
      {
        title: "Abnormal Event Communication Flow",
        category: "CRM",
        tags: "crm,atc,cabin,coordination",
        content:
          "Fluxo de comunicacao recomendado em evento anormal: cockpit interno, cabine, ATC, OCC e manutencao, com checkpoints de confirmacao.",
        reference: "CRM Handbook",
      },
      {
        title: "Engine Trend Monitoring - Practical Guide",
        category: "Engineering",
        tags: "egt,trend-monitoring,maintenance",
        content:
          "Guia rapido para leitura de tendencia de EGT e variaveis correlatas, com criterios de alerta para abertura de tarefa de manutencao.",
        reference: "Tech Note ENG-44",
      },
      {
        title: "Runway Condition Decision Notes",
        category: "Operations",
        tags: "runway,braking,landing-distance",
        content:
          "Notas de apoio para decisao em pista contaminada: combinacao de braking action, vento e margem de distancia de pouso.",
        reference: "Ops Bulletin 2026-03",
      },
      {
        title: "Turnaround Risk Checklist",
        category: "Ground Ops",
        tags: "turnaround,ground,coordination",
        content:
          "Checklist de risco para janela curta de solo: recursos criticos, interfaces entre equipes e pontos de falha recorrentes.",
        reference: "Ramp Coordination Guide",
      },
    ],
  });

  await prisma.briefingNote.createMany({
    data: [
      {
        title: "Morning Briefing - Congested Terminal Area",
        type: "BRIEFING",
        content:
          "Priorizar disciplina de energia na chegada, revisao de STAR alternativa e atencao a holdings provaveis no setor leste.",
        flightRef: "AIP-231",
        eventDate: hoursAgo(12),
        authorId: admin.id,
      },
      {
        title: "Observation - Ground Crew Handoff",
        type: "OBSERVATION",
        content:
          "Padronizacao de fraseologia no handoff de solo reduziu retrabalho no pushback durante a janela da tarde.",
        eventDate: daysAgo(1),
        authorId: dutyOfficer.id,
      },
      {
        title: "Note - EGT Monitoring Follow-up",
        type: "NOTE",
        content:
          "Acompanhar leitura de EGT no motor #2 por mais 6 ciclos antes de decidir antecipacao de inspecao.",
        flightRef: "AIP-244",
        eventDate: hoursAgo(20),
        authorId: admin.id,
      },
      {
        title: "Briefing - Weather Degradation Window",
        type: "BRIEFING",
        content:
          "Janelas de visibilidade reduzida entre 16h e 18h locais. Preparar alternado primario e secundario com combustivel de margem.",
        eventDate: hoursAgo(3),
        authorId: dutyOfficer.id,
      },
      {
        title: "Observation - Checklist Adoption",
        type: "OBSERVATION",
        content:
          "Time reportou melhor aderencia ao checklist de turnaround apos ajuste de ordem dos itens no painel.",
        authorId: admin.id,
      },
    ],
  });

  await prisma.assistantInteraction.createMany({
    data: [
      {
        question: "Quais gatilhos devo usar para alternar em meteo degradada?",
        answer:
          "Use gatilhos objetivos: minima de aproximacao, trend de meteo, combustivel remanescente e carga de trabalho da tripulacao. Decisao deve ser antecipada quando margens encolhem.",
        context: "weather,alternate,decision-support",
        userId: admin.id,
      },
      {
        question: "Qual estrutura minima para um bom briefing de saida?",
        answer:
          "Estruture em quatro blocos: estrategia da perna, ameacas previstas, gatilhos de decisao e distribuicao clara de funcoes PF/PM.",
        context: "briefing,crm,departure",
        userId: dutyOfficer.id,
      },
      {
        question: "Como priorizar ocorrencias abertas sem perder rastreabilidade?",
        answer:
          "Classifique por risco operacional (severidade x exposicao), defina dono responsavel e registre proxima acao com prazo. Mantenha update curto e objetivo a cada transicao de status.",
        context: "incident-log,prioritization",
        userId: admin.id,
      },
      {
        question: "Existe recomendacao para turnarounds com janela curta?",
        answer:
          "Sim. Antecipe interfaces criticas entre OCC, solo e cockpit, valide dependencias de pushback e mantenha checklist de riscos visivel para toda a equipe.",
        context: "ground-ops,turnaround",
        userId: dutyOfficer.id,
      },
    ],
  });

  console.log("Seed concluido com sucesso.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

