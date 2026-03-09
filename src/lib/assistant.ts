export function buildMockAssistantResponse(question: string): string {
  const normalized = question.toLowerCase();

  if (normalized.includes("briefing")) {
    return "Para briefing operacional, priorize cenario meteo, responsabilidades PF/PM, gatilhos de decisao e estrategia de alternado. O AIPA atua como apoio para organizar estas referencias.";
  }

  if (normalized.includes("emerg") || normalized.includes("anormal")) {
    return "Em condicao anormal, confirme checklist aplicavel, estabilize tarefas criticas, alinhe comunicacao com ATC e registre a linha de decisao. Esta resposta e assistiva e nao substitui SOP/QRH oficial.";
  }

  if (normalized.includes("checklist")) {
    return "Sugestao: filtre checklists por fase de operacao e destaque itens criticos no topo. Use historico de execucao para rastrear consistencia da preparacao.";
  }

  if (normalized.includes("ocorr") || normalized.includes("incident")) {
    return "Classifique severidade e status no primeiro registro, mantendo observacoes objetivas e acionaveis. Isso melhora rastreabilidade para analise posterior.";
  }

  return "Posso ajudar com consulta contextual, organizacao de procedimentos e preparacao operacional. O AIPA e uma plataforma de decision support: apoio informacional sem substituir o julgamento do piloto.";
}