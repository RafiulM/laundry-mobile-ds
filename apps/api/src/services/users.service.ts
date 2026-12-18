import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { and, asc, eq, ne, or, sql } from "drizzle-orm";
import type { UserDto, UserRole } from "@starter/shared/types";
import type {
  CreateUserInput,
  UpdateUserInput,
} from "@starter/shared/validators/users";
import { db } from "../db";
import { account, session, user } from "../db/schema";
import { HttpError } from "../lib/http-error";
import { phoneCandidates, phoneDigits } from "../lib/phone";

const userFields = {
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isActive: user.isActive,
  banned: user.banned,
  createdAt: user.createdAt,
};

type UserRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string | null;
  isActive: boolean;
  banned: boolean | null;
  createdAt: Date;
};

function mapUser(row: UserRow): UserDto {
  const role: UserRole = (row.role ?? "")
    .split(",")
    .map((part) => part.trim())
    .includes("owner")
    ? "owner"
    : "staff";
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role,
    isActive: row.isActive && !row.banned,
    createdAt: row.createdAt.toISOString(),
  };
}

async function ensurePhoneAvailable(phone: string, ignoreUserId?: string) {
  if (!phoneDigits(phone)) return;
  const matches = phoneCandidates(phone).map(
    (candidate) =>
      sql`regexp_replace(${user.phone}, '[^0-9]', '', 'g') = ${candidate}`,
  );
  const conditions = [or(...matches)!];
  if (ignoreUserId) conditions.push(ne(user.id, ignoreUserId));
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(...conditions))
    .limit(1);
  if (existing)
    throw new HttpError(
      409,
      "PHONE_TAKEN",
      "Nomor HP sudah digunakan akun lain.",
    );
}

export async function listUsers() {
  const rows = await db
    .select(userFields)
    .from(user)
    .orderBy(
      sql`case when ${user.role} = 'owner' then 0 else 1 end`,
      asc(user.createdAt),
    );
  return rows.map(mapUser);
}

export async function createLaundryUser(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: UserRole;
}) {
  const email = input.email.trim().toLowerCase();
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${email}`)
    .limit(1);
  if (existing)
    throw new HttpError(409, "EMAIL_TAKEN", "Email sudah digunakan akun lain.");
  await ensurePhoneAvailable(input.phone?.trim() ?? "");

  const userId = randomUUID();
  const passwordHash = await hashPassword(input.password);
  await db.transaction(async (tx) => {
    await tx.insert(user).values({
      id: userId,
      name: input.name.trim(),
      email,
      emailVerified: false,
      image: null,
      phone: input.phone?.trim() ?? "",
      isActive: true,
      role: input.role,
      banned: false,
      banReason: null,
      banExpires: null,
    });
    await tx.insert(account).values({
      id: randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
    });
  });
  const [row] = await db
    .select(userFields)
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return mapUser(row);
}

export async function createStaff(input: CreateUserInput) {
  return createLaundryUser({
    name: input.name,
    email: input.email,
    password: input.password,
    phone: input.phone,
    role: "staff",
  });
}

export async function updateUser(
  actorId: string,
  targetId: string,
  input: UpdateUserInput,
) {
  const [target] = await db
    .select(userFields)
    .from(user)
    .where(eq(user.id, targetId))
    .limit(1);
  if (!target)
    throw new HttpError(404, "NOT_FOUND", "Pengguna tidak ditemukan.");

  const currentRole: UserRole = (target.role ?? "")
    .split(",")
    .map((part) => part.trim())
    .includes("owner")
    ? "owner"
    : "staff";
  const currentActive = target.isActive && !target.banned;
  const nextRole = input.role ?? currentRole;
  const nextActive = input.isActive ?? currentActive;

  if (
    targetId === actorId &&
    (nextRole !== currentRole || nextActive === false)
  )
    throw new HttpError(
      422,
      "SELF_ACCESS",
      "Tidak bisa menonaktifkan atau mengubah peran akun sendiri.",
    );

  if (
    currentRole === "owner" &&
    (nextRole !== "owner" || nextActive === false)
  ) {
    const owners = await db
      .select(userFields)
      .from(user)
      .where(sql`${user.role} like '%owner%'`);
    const otherActiveOwner = owners.some(
      (owner) => owner.id !== targetId && owner.isActive && !owner.banned,
    );
    if (!otherActiveOwner)
      throw new HttpError(
        422,
        "LAST_OWNER",
        "Minimal harus ada satu pemilik aktif.",
      );
  }

  if (input.phone !== undefined)
    await ensurePhoneAvailable(input.phone, targetId);

  const values: Partial<typeof user.$inferInsert> = {};
  if (input.name !== undefined) values.name = input.name;
  if (input.phone !== undefined) values.phone = input.phone;
  if (input.role !== undefined) values.role = nextRole;
  if (input.isActive !== undefined) {
    values.isActive = nextActive;
    values.banned = !nextActive;
    values.banReason = nextActive ? null : "Dinonaktifkan oleh pemilik";
    values.banExpires = null;
  }

  const [updated] = await db.transaction(async (tx) => {
    const result = await tx
      .update(user)
      .set(values)
      .where(eq(user.id, targetId))
      .returning(userFields);
    if (!nextActive)
      await tx.delete(session).where(eq(session.userId, targetId));
    return result;
  });
  return mapUser(updated);
}
