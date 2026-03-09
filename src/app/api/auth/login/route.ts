import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/security";
import { loginSchema } from "@/lib/validations";
import { toUserRole } from "@/lib/authorization";
import {
  buildLoginAttemptKey,
  getLoginRateLimitState,
  registerLoginFailure,
  registerLoginSuccess,
} from "@/lib/auth-rate-limit";

function getRequestIp(): string {
  const headerStore = headers();
  return (
    headerStore.get("x-forwarded-for") ??
    headerStore.get("x-real-ip") ??
    "unknown"
  );
}

export async function POST(request: Request) {
  try {
    const payload = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(payload);

    const email = parsed.success ? parsed.data.email.toLowerCase() : "unknown";
    const attemptKey = buildLoginAttemptKey(email, getRequestIp());
    const rateLimit = getLoginRateLimitState(attemptKey);

    if (rateLimit.blocked) {
      return NextResponse.json(
        {
          error: `Muitas tentativas de login. Tente novamente em ${rateLimit.retryAfterSeconds}s.`,
        },
        { status: 429 },
      );
    }

    if (!parsed.success) {
      registerLoginFailure(attemptKey);
      return NextResponse.json({ error: "Credenciais invalidas." }, { status: 400 });
    }

    const user = await db.user.findUnique({ where: { email } });

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      registerLoginFailure(attemptKey);
      return NextResponse.json({ error: "Usuario ou senha incorretos." }, { status: 401 });
    }

    const role = toUserRole(user.role);

    if (!role) {
      return NextResponse.json({ error: "Perfil de usuario invalido." }, { status: 500 });
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role,
    });

    registerLoginSuccess(attemptKey);

    cookies().set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
      priority: "high",
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role,
      },
    });
  } catch {
    return NextResponse.json({ error: "Falha interna de autenticacao." }, { status: 500 });
  }
}
