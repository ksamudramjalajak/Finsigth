import { cookies } from "next/headers";
import { readDb, toPublicUser } from "./db";
import { signSessionToken, verifySessionToken } from "./security";
import { PublicUser, User } from "@/types";

export const SESSION_COOKIE_NAME = "finsight_session";

export function createSessionCookieValue(userId: string): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  return signSessionToken({ userId, exp });
}

export function getAuthenticatedUserRecord(): User | null {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = readDb();
  const user = db.users.find((u) => u.id === payload.userId);
  return user ?? null;
}

export function getAuthenticatedUser(): PublicUser | null {
  const user = getAuthenticatedUserRecord();
  return user ? toPublicUser(user) : null;
}
