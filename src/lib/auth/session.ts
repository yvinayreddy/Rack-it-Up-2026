/**
 * Session lookup.
 *
 * A session is a signed cookie rather than a database row: the payload carries
 * the user id and an expiry, and the signature is an HMAC of that payload keyed
 * with AUTH_SECRET. Nothing in the cookie is trusted without a valid signature,
 * and there is no session table to garbage-collect.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { prisma } from "@/lib/db/client";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
}

export const SESSION_COOKIE = "rackitup_session";

/** 30 days. Long enough to stay signed in, short enough to expire stale links. */
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

interface SessionPayload {
  /** User id. */
  sub: string;
  /** Expiry, in seconds since the epoch. */
  exp: number;
}

function sign(payload: string) {
  return createHmac("sha256", env.AUTH_SECRET).update(payload).digest("base64url");
}

function encodeToken(userId: string) {
  const payload: SessionPayload = {
    sub: userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

function decodeToken(token: string): SessionPayload | null {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expected = Buffer.from(sign(encoded));
  const provided = Buffer.from(signature);
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (typeof payload.sub !== "string" || typeof payload.exp !== "number") return null;
    if (payload.exp * 1000 <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = decodeToken(token);
  if (!payload) return null;

  // The row can disappear while a cookie is still valid (account deleted), so
  // the signature alone is not enough.
  return prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, name: true },
  });
}

export class UnauthenticatedError extends Error {
  constructor(message = "Not authenticated. Sign in and retry.") {
    super(message);
    this.name = "UnauthenticatedError";
  }
}

/** Throwing variant for route handlers that need a user to continue. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthenticatedError();
  return user;
}

/** Attach the session cookie. Only valid inside a route handler or server action. */
export async function startSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, encodeToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
