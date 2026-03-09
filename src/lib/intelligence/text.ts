const STOP_WORDS = new Set<string>([
  "a",
  "ao",
  "aos",
  "as",
  "com",
  "da",
  "das",
  "de",
  "do",
  "dos",
  "e",
  "em",
  "entre",
  "na",
  "nas",
  "no",
  "nos",
  "o",
  "os",
  "ou",
  "para",
  "por",
  "que",
  "se",
  "sem",
  "um",
  "uma",
  "and",
  "for",
  "in",
  "of",
  "on",
  "or",
  "the",
  "to",
]);

const TOKEN_EXPANSIONS: Record<string, string[]> = {
  briefing: ["crm", "departure", "saida", "decolagem", "cockpit"],
  checklist: ["procedimento", "procedure", "item", "pre-flight", "pre-voo"],
  incidente: ["ocorrencia", "incident", "evento", "anormal", "abnormal"],
  meteo: ["weather", "taf", "metar", "teto", "visibilidade", "vento"],
  emergencia: ["fire", "smoke", "fogo", "fumaca", "mayday", "qrh"],
  motor: ["engine", "egt", "thrust", "vibracao"],
  pista: ["runway", "braking", "contaminada", "landing"],
};

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(value: string): string[] {
  const normalized = normalizeText(value);

  if (!normalized) {
    return [];
  }

  const unique = new Set<string>();

  for (const token of normalized.split(" ")) {
    if (token.length < 2) {
      continue;
    }

    if (STOP_WORDS.has(token)) {
      continue;
    }

    unique.add(token);
  }

  return [...unique];
}

function isTokenRelated(token: string, key: string, variants: string[]): boolean {
  if (token === key || token.startsWith(key)) {
    return true;
  }

  return variants.some((variant) => token === variant || token.startsWith(variant));
}

export function expandTokens(tokens: string[]): string[] {
  const expanded = new Set<string>(tokens);

  for (const token of tokens) {
    for (const [key, variants] of Object.entries(TOKEN_EXPANSIONS)) {
      if (!isTokenRelated(token, key, variants)) {
        continue;
      }

      expanded.add(key);
      for (const variant of variants) {
        expanded.add(variant);
      }
    }
  }

  return [...expanded];
}

export function scoreTermMatches(text: string, terms: string[], weight: number): number {
  if (!text || terms.length === 0) {
    return 0;
  }

  let score = 0;

  for (const term of terms) {
    if (text.includes(term)) {
      score += weight;
    }
  }

  return score;
}

export function matchedTerms(text: string, terms: string[]): string[] {
  if (!text || terms.length === 0) {
    return [];
  }

  const matches = terms.filter((term) => text.includes(term));
  return [...new Set(matches)].slice(0, 8);
}

export function buildSnippet(content: string, terms: string[], fallbackLength = 200): string {
  const normalizedContent = normalizeText(content);

  if (!normalizedContent) {
    return "Sem trecho relevante disponivel.";
  }

  for (const term of terms) {
    const index = normalizedContent.indexOf(term);

    if (index < 0) {
      continue;
    }

    const start = Math.max(0, index - 70);
    const end = Math.min(normalizedContent.length, index + 130);
    const excerpt = normalizedContent.slice(start, end).trim();
    return `${excerpt}${end < normalizedContent.length ? "..." : ""}`;
  }

  const fallback = normalizedContent.slice(0, fallbackLength).trim();
  return `${fallback}${normalizedContent.length > fallbackLength ? "..." : ""}`;
}
