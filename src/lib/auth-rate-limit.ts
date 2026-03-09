type AttemptEntry = {
  attempts: number;
  firstAttemptAt: number;
  blockedUntil: number;
};

const MAX_ATTEMPTS = 6;
const WINDOW_MS = 10 * 60 * 1000;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_TRACKED_KEYS = 3000;

const attemptsByKey = new Map<string, AttemptEntry>();

function nowMs() {
  return Date.now();
}

function normalizeIp(ip: string | null | undefined): string {
  if (!ip) {
    return "unknown";
  }

  return ip.split(",")[0].trim() || "unknown";
}

function cleanupExpiredEntries(referenceMs: number) {
  if (attemptsByKey.size <= MAX_TRACKED_KEYS) {
    return;
  }

  for (const [key, entry] of attemptsByKey.entries()) {
    const hasExpiredWindow = referenceMs - entry.firstAttemptAt > WINDOW_MS;
    const blockExpired = entry.blockedUntil > 0 && referenceMs >= entry.blockedUntil;

    if (hasExpiredWindow || blockExpired) {
      attemptsByKey.delete(key);
    }
  }
}

export function buildLoginAttemptKey(email: string, ip: string | null | undefined): string {
  return `${email.toLowerCase().trim()}|${normalizeIp(ip)}`;
}

export function getLoginRateLimitState(key: string): {
  blocked: boolean;
  retryAfterSeconds: number;
} {
  const referenceMs = nowMs();
  cleanupExpiredEntries(referenceMs);

  const entry = attemptsByKey.get(key);
  if (!entry) {
    return { blocked: false, retryAfterSeconds: 0 };
  }

  if (entry.blockedUntil > referenceMs) {
    return {
      blocked: true,
      retryAfterSeconds: Math.ceil((entry.blockedUntil - referenceMs) / 1000),
    };
  }

  if (referenceMs - entry.firstAttemptAt > WINDOW_MS) {
    attemptsByKey.delete(key);
  }

  return { blocked: false, retryAfterSeconds: 0 };
}

export function registerLoginFailure(key: string): void {
  const referenceMs = nowMs();
  const current = attemptsByKey.get(key);

  if (!current || referenceMs - current.firstAttemptAt > WINDOW_MS) {
    attemptsByKey.set(key, {
      attempts: 1,
      firstAttemptAt: referenceMs,
      blockedUntil: 0,
    });
    return;
  }

  const attempts = current.attempts + 1;
  const blockedUntil = attempts >= MAX_ATTEMPTS ? referenceMs + BLOCK_MS : 0;

  attemptsByKey.set(key, {
    attempts,
    firstAttemptAt: current.firstAttemptAt,
    blockedUntil,
  });
}

export function registerLoginSuccess(key: string): void {
  attemptsByKey.delete(key);
}
