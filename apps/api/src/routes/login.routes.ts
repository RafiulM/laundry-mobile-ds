import { Router } from "express";
import { and, eq, or, sql } from "drizzle-orm";
import { verifyPassword } from "better-auth/crypto";
import { resolveLoginSchema } from "@starter/shared/validators/auth";
import { db } from "../db";
import { account, user } from "../db/schema";
import { HttpError } from "../lib/http-error";
import { phoneCandidates } from "../lib/phone";
import { jsonBody } from "../middleware/body";
import { requireTrustedOrigin } from "../middleware/origin";

// Resolves an email OR phone number to the account email after verifying the
// password. The app then uses Better Auth's normal sign-in so the Expo client
// stores the session cookie itself.
export const loginRouter = Router();

const WINDOW_MS = 5 * 60_000;
const MAX_ATTEMPTS = 15;
const attempts = new Map<string, { count: number; resetAt: number }>();

function rateLimit(key: string) {
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  if (current.count >= MAX_ATTEMPTS)
    throw new HttpError(
      429,
      "TOO_MANY_REQUESTS",
      "Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi.",
    );
  current.count += 1;
}

const selectFields = {
  id: user.id,
  email: user.email,
  isActive: user.isActive,
  banned: user.banned,
  password: account.password,
};

loginRouter.post(
  "/resolve",
  requireTrustedOrigin,
  jsonBody,
  async (req, res) => {
    const input = resolveLoginSchema.parse(req.body);
    const identifier = input.identifier.trim();
    const limitKey = `${req.ip ?? "unknown"}:${identifier.toLowerCase()}`;
    rateLimit(limitKey);

    let row:
      | {
          id: string;
          email: string;
          isActive: boolean;
          banned: boolean | null;
          password: string | null;
        }
      | undefined;

    if (identifier.includes("@")) {
      [row] = await db
        .select(selectFields)
        .from(user)
        .innerJoin(
          account,
          and(
            eq(account.userId, user.id),
            eq(account.providerId, "credential"),
          ),
        )
        .where(sql`lower(${user.email}) = ${identifier.toLowerCase()}`)
        .limit(1);
    } else {
      const candidates = phoneCandidates(identifier);
      if (candidates.length) {
        const phoneMatches = candidates.map(
          (candidate) =>
            sql`regexp_replace(${user.phone}, '[^0-9]', '', 'g') = ${candidate}`,
        );
        [row] = await db
          .select(selectFields)
          .from(user)
          .innerJoin(
            account,
            and(
              eq(account.userId, user.id),
              eq(account.providerId, "credential"),
            ),
          )
          .where(or(...phoneMatches))
          .limit(1);
      }
    }

    if (!row?.password)
      throw new HttpError(
        401,
        "INVALID_CREDENTIALS",
        "Email/HP atau kata sandi salah.",
      );
    const valid = await verifyPassword({
      hash: row.password,
      password: input.password,
    });
    if (!valid)
      throw new HttpError(
        401,
        "INVALID_CREDENTIALS",
        "Email/HP atau kata sandi salah.",
      );
    if (!row.isActive || row.banned)
      throw new HttpError(
        403,
        "BANNED_USER",
        "Akun ini sudah dinonaktifkan. Hubungi pemilik outlet.",
      );

    attempts.delete(limitKey);
    res.json({ data: { email: row.email } });
  },
);
