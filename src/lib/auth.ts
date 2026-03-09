import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { isUserRole, type UserRole } from "@/lib/authorization";

export type SessionUser = {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
};

export const SESSION_COOKIE_NAME = "aipa_session";

const fallbackSecret = "aipa-local-dev-secret-key-change-me";
let cachedSecret: Uint8Array | null = null;

function getJwtSecret(): Uint8Array {
  if (cachedSecret) {
    return cachedSecret;
  }

  const envSecret = process.env.AUTH_SECRET?.trim();
  const effectiveSecret = envSecret || fallbackSecret;

  if (
    process.env.NODE_ENV === "production" &&
    (effectiveSecret === fallbackSecret || effectiveSecret.length < 32)
  ) {
    throw new Error("AUTH_SECRET inseguro para ambiente de producao.");
  }

  cachedSecret = new TextEncoder().encode(effectiveSecret);
  return cachedSecret;
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    userId: user.userId,
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());

    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.role !== "string" ||
      !isUserRole(payload.role)
    ) {
      return null;
    }

    return {
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionUser | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return verifySessionToken(token);
}

export async function requireServerSession(): Promise<SessionUser> {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function getSessionFromRequest(request: NextRequest): Promise<SessionUser | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return verifySessionToken(token);
}
