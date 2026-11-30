import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { redirect } from "next/navigation";
import { db } from "./db";
import type { Role } from "./types";

const COOKIE_NAME = "found_it_session";
const SESSION_DAYS = 7;

const secretKey = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? "found-it-local-session-secret",
);

export type SessionUser = {
  userId: number;
  fullName: string;
  email: string;
  role: Role;
};

export async function createSession(user: {
  user_id: number;
  full_name: string;
  role: Role;
}) {
  const token = await new SignJWT({ name: user.full_name, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.user_id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey);

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE_NAME);
}

// Verifies the signed cookie, then reloads the row so the role is always current.
export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  let userId: number;
  try {
    const { payload } = await jwtVerify(token, secretKey);
    userId = Number(payload.sub);
    if (!Number.isInteger(userId)) return null;
  } catch {
    return null;
  }

  const row = db
    .prepare("SELECT user_id, full_name, email, role FROM users WHERE user_id = ?")
    .get(userId) as { user_id: number; full_name: string; email: string; role: Role } | undefined;

  if (!row) return null;
  return {
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/items");
  return user;
}
