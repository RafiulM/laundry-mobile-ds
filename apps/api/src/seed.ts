// Local demo seed: owner + staff accounts, services, outlet settings, and a
// small set of customers/orders so every screen has real data to show.
// Run with: pnpm db:seed
import "./load-env";
import { randomUUID } from "node:crypto";
import { asc, sql } from "drizzle-orm";
import { db } from "./db";
import {
  customers,
  orderItems,
  orders,
  orderStatusLogs,
  payments,
  services,
  user,
} from "./db/schema";
import {
  DAY_MS,
  addDays,
  jakartaDateString,
  startOfJakartaDay,
} from "./lib/dates";
import { roundMoney } from "./lib/money";
import { ensureSettings } from "./services/settings.service";
import { createLaundryUser } from "./services/users.service";

const OWNER = {
  name: "Yuni Lestari",
  email: "owner@kelolalaundry.id",
  phone: "0812-9000-1234",
  password: process.env.SEED_OWNER_PASSWORD ?? "OwnerLaundry#2026",
};
const STAFF = {
  name: "Rina Kusuma",
  email: "rina@kelolalaundry.id",
  phone: "0812-3456-7890",
  password: process.env.SEED_STAFF_PASSWORD ?? "StaffLaundry#2026",
};

async function ensureUser(input: typeof OWNER & { role: "owner" | "staff" }) {
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${input.email.toLowerCase()}`)
    .limit(1);
  if (existing) return existing.id;
  const created = await createLaundryUser({ ...input, role: input.role });
  console.log(`Membuat akun ${input.role}: ${created.email}`);
  return created.id;
}

async function countRows(
  table: typeof services | typeof customers | typeof orders,
) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(table);
  return row?.count ?? 0;
}

async function seed() {
  await ensureSettings();
  const ownerId = await ensureUser({ ...OWNER, role: "owner" });
  const staffId = await ensureUser({ ...STAFF, role: "staff" });

  if ((await countRows(services)) === 0) {
    const base = Date.now() - 60_000;
    await db.insert(services).values(
      [
        ["Cuci Kering Lipat", "kg", 7000, 2, false, true],
        ["Cuci Setrika", "kg", 8000, 3, false, true],
        ["Setrika Saja", "kg", 5000, 2, false, true],
        ["Cuci Ekspres", "kg", 12000, 1, true, true],
        ["Kemeja Satuan", "pcs", 10000, 2, false, true],
        ["Bed Cover", "pcs", 35000, 3, false, false],
      ].map(([name, unit, price, days, express, active], index) => ({
        name: name as string,
        unit: unit as "kg" | "pcs" | "paket",
        pricePerUnit: String(price),
        estimatedDays: Number(days),
        isExpress: Boolean(express),
        isActive: Boolean(active),
        createdAt: new Date(base + index * 1000),
        updatedAt: new Date(base + index * 1000),
      })),
    );
    console.log("Membuat 6 layanan contoh.");
  }

  if ((await countRows(customers)) === 0) {
    const base = Date.now() - 120_000;
    await db.insert(customers).values(
      [
        [
          "Dewi Lestari",
          "081234567890",
          "Jl. Melati No. 8, Depok",
          "Pelanggan langganan",
        ],
        ["Budi Santoso", "081298765432", "Jl. Kenanga No. 3, Depok", ""],
        [
          "Siti Rahmawati",
          "081399887766",
          "Perumahan Griya Asri Blok C2",
          "Minta notifikasi WhatsApp",
        ],
        ["Andi Wijaya", "081377665544", "Jl. Mawar No. 12, Depok", ""],
        ["Rani Saputra", "081222223333", "Jl. Anggrek No. 5, Depok", ""],
        ["Maya Putri", "081355556666", "Jl. Cempaka No. 9, Depok", ""],
        [
          "Agus Setiawan",
          "081344447777",
          "Jl. Dahlia No. 2, Depok",
          "Cuci terpisah",
        ],
        ["Lina Marlina", "081366668888", "Jl. Flamboyan No. 7, Depok", ""],
      ].map(([name, phone, address, notes], index) => ({
        name,
        phone,
        address,
        notes,
        createdAt: new Date(base + index * 1000),
        updatedAt: new Date(base + index * 1000),
      })),
    );
    console.log("Membuat 8 pelanggan contoh.");
  }

  if ((await countRows(orders)) === 0) {
    const serviceRows = await db
      .select()
      .from(services)
      .orderBy(asc(services.createdAt), asc(services.id));
    const customerRows = await db
      .select()
      .from(customers)
      .orderBy(asc(customers.createdAt), asc(customers.id));
    const today = jakartaDateString();
    const dayCounters = new Map<string, number>();
    const definitions: Array<{
      daysAgo: number;
      hour: number;
      minute: number;
      customer: number;
      items: Array<[number, number]>;
      discount?: number;
      status:
        | "received"
        | "washing"
        | "ironing"
        | "ready"
        | "picked_up"
        | "cancelled";
      payment: "unpaid" | "partial" | "paid";
      method?: "cash" | "transfer";
      notes?: string;
    }> = [
      {
        daysAgo: 0,
        hour: 8,
        minute: 5,
        customer: 0,
        items: [[0, 3]],
        status: "ready",
        payment: "partial",
        method: "cash",
        notes: "Pisahkan baju putih",
      },
      {
        daysAgo: 0,
        hour: 8,
        minute: 30,
        customer: 1,
        items: [[1, 4]],
        status: "washing",
        payment: "unpaid",
      },
      {
        daysAgo: 0,
        hour: 9,
        minute: 10,
        customer: 2,
        items: [[3, 2]],
        status: "received",
        payment: "paid",
        method: "transfer",
      },
      {
        daysAgo: 0,
        hour: 9,
        minute: 45,
        customer: 3,
        items: [[4, 3]],
        status: "ironing",
        payment: "unpaid",
      },
      {
        daysAgo: 0,
        hour: 10,
        minute: 15,
        customer: 4,
        items: [
          [0, 2],
          [4, 1],
        ],
        status: "ready",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 0,
        hour: 7,
        minute: 20,
        customer: 5,
        items: [[2, 4]],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 1,
        hour: 9,
        minute: 0,
        customer: 6,
        items: [
          [1, 5],
          [2, 2],
        ],
        status: "picked_up",
        payment: "paid",
        method: "transfer",
      },
      {
        daysAgo: 1,
        hour: 11,
        minute: 30,
        customer: 7,
        items: [[3, 3]],
        status: "ready",
        payment: "partial",
        method: "cash",
      },
      {
        daysAgo: 1,
        hour: 14,
        minute: 0,
        customer: 0,
        items: [[0, 5]],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 2,
        hour: 8,
        minute: 45,
        customer: 2,
        items: [
          [0, 4],
          [1, 1],
        ],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 2,
        hour: 13,
        minute: 15,
        customer: 1,
        items: [[4, 4]],
        status: "picked_up",
        payment: "paid",
        method: "transfer",
      },
      {
        daysAgo: 3,
        hour: 10,
        minute: 0,
        customer: 5,
        items: [[2, 6]],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 3,
        hour: 15,
        minute: 20,
        customer: 4,
        items: [[0, 2]],
        status: "cancelled",
        payment: "unpaid",
      },
      {
        daysAgo: 4,
        hour: 9,
        minute: 30,
        customer: 3,
        items: [
          [3, 1],
          [4, 2],
        ],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 4,
        hour: 16,
        minute: 0,
        customer: 6,
        items: [[0, 4]],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 5,
        hour: 10,
        minute: 30,
        customer: 7,
        items: [[1, 3]],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 5,
        hour: 13,
        minute: 15,
        customer: 2,
        items: [
          [0, 6],
          [4, 2],
        ],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 6,
        hour: 9,
        minute: 45,
        customer: 0,
        items: [
          [1, 5],
          [3, 2],
        ],
        status: "picked_up",
        payment: "paid",
        method: "transfer",
      },
      {
        daysAgo: 7,
        hour: 11,
        minute: 0,
        customer: 6,
        items: [
          [2, 6],
          [4, 3],
        ],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 8,
        hour: 14,
        minute: 20,
        customer: 1,
        items: [
          [0, 8],
          [1, 3],
        ],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 9,
        hour: 10,
        minute: 15,
        customer: 3,
        items: [
          [3, 4],
          [4, 2],
        ],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
      {
        daysAgo: 10,
        hour: 15,
        minute: 30,
        customer: 4,
        items: [[5, 1]],
        status: "picked_up",
        payment: "paid",
        method: "cash",
      },
    ];
    const progression = [
      "received",
      "washing",
      "ironing",
      "ready",
      "picked_up",
    ] as const;

    for (const definition of definitions) {
      const anchor = addDays(startOfJakartaDay(today), -definition.daysAgo);
      const dateKey = jakartaDateString(anchor);
      const receivedAt = new Date(
        anchor.getTime() +
          definition.hour * 3_600_000 +
          definition.minute * 60_000,
      );
      const sequence = (dayCounters.get(dateKey) ?? 0) + 1;
      dayCounters.set(dateKey, sequence);
      const orderCode = `KLD-${dateKey.slice(5).replace("-", "")}-${String(sequence).padStart(3, "0")}`;
      const customer = customerRows[definition.customer];
      let subtotal = 0;
      let maxDays = 0;
      const items = definition.items.map(([serviceIndex, quantity]) => {
        const service = serviceRows[serviceIndex];
        const unitPrice = Number(service.pricePerUnit);
        const lineSubtotal = roundMoney(unitPrice * quantity);
        subtotal += lineSubtotal;
        maxDays = Math.max(maxDays, service.estimatedDays);
        return {
          serviceId: service.id,
          serviceName: service.name,
          unit: service.unit,
          quantity: String(quantity),
          unitPrice: String(unitPrice),
          subtotal: String(lineSubtotal),
          notes: "",
        };
      });
      const discount = definition.discount ?? 0;
      const totalAmount = roundMoney(subtotal - discount);
      const estimatedDoneAt = new Date(receivedAt.getTime() + maxDays * DAY_MS);
      const orderId = randomUUID();
      const steps =
        definition.status === "cancelled"
          ? (["received", "cancelled"] as const)
          : progression.slice(0, progression.indexOf(definition.status) + 1);
      const logTimes = steps.map(
        (_, index) =>
          new Date(
            Math.min(Date.now(), receivedAt.getTime() + index * 2 * 3_600_000),
          ),
      );
      const lastLogTime = logTimes[logTimes.length - 1];

      await db.transaction(async (tx) => {
        await tx.insert(orders).values({
          id: orderId,
          orderCode,
          customerId: customer.id,
          createdBy: staffId,
          status: definition.status,
          subtotal: String(subtotal),
          discount: String(discount),
          totalAmount: String(totalAmount),
          paymentStatus: definition.payment,
          receivedAt,
          estimatedDoneAt,
          pickedUpAt: definition.status === "picked_up" ? lastLogTime : null,
          notes: definition.notes ?? "",
          createdAt: receivedAt,
          updatedAt: lastLogTime,
        });
        await tx.insert(orderItems).values(
          items.map((item, index) => ({
            ...item,
            orderId,
            createdAt: new Date(receivedAt.getTime() + index * 1000),
          })),
        );
        for (let index = 0; index < steps.length; index += 1) {
          await tx.insert(orderStatusLogs).values({
            orderId,
            fromStatus: index === 0 ? null : steps[index - 1],
            toStatus: steps[index],
            changedBy: index % 2 === 0 ? staffId : ownerId,
            changedAt: logTimes[index],
          });
        }
        if (
          definition.payment !== "unpaid" &&
          definition.status !== "cancelled"
        ) {
          const amount =
            definition.payment === "paid"
              ? totalAmount
              : roundMoney(totalAmount * 0.5);
          await tx.insert(payments).values({
            orderId,
            amount: String(amount),
            method: definition.method ?? "cash",
            receivedBy: staffId,
            paidAt: receivedAt,
            notes: "",
          });
        }
      });
    }
    console.log(`Membuat ${definitions.length} order contoh.`);
  }

  const [serviceCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(services);
  const [customerCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(customers);
  const [orderCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders);
  console.log(
    `Seed selesai: ${serviceCount.count} layanan, ${customerCount.count} pelanggan, ${orderCount.count} order.`,
  );
}

try {
  await seed();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  const { pool } = await import("./db");
  await pool.end().catch(() => {});
}
