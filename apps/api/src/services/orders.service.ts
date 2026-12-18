import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lt,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import type {
  OrderDto,
  OrderItemDto,
  OrderStatus,
  OrderStatusLogDto,
  PaymentDto,
  PaymentMethod,
  PaymentStatus,
  ReceiptDto,
} from "@starter/shared/types";
import type {
  CreateOrderInput,
  CreatePaymentInput,
  ListOrdersInput,
} from "@starter/shared/validators/orders";
import { db } from "../db";
import {
  customers,
  orderItems,
  orders,
  orderStatusLogs,
  payments,
  services,
  user,
} from "../db/schema";
import {
  DAY_MS,
  endOfJakartaDay,
  formatDateId,
  jakartaDateString,
  startOfJakartaDay,
} from "../lib/dates";
import { HttpError } from "../lib/http-error";
import { formatRupiah, roundMoney, toNumber } from "../lib/money";
import { DEFAULT_RECEIPT_TEMPLATE, ensureSettings } from "./settings.service";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  received: "Diterima",
  washing: "Dicuci",
  ironing: "Disetrika",
  ready: "Siap diambil",
  picked_up: "Diambil",
  cancelled: "Dibatalkan",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Belum bayar",
  partial: "Bayar sebagian",
  paid: "Lunas",
};

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  received: "washing",
  washing: "ironing",
  ironing: "ready",
  ready: "picked_up",
};

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  received: ["washing", "cancelled"],
  washing: ["ironing", "cancelled"],
  ironing: ["ready", "cancelled"],
  ready: ["picked_up", "cancelled"],
  picked_up: [],
  cancelled: [],
};

const orderSelect = {
  id: orders.id,
  orderCode: orders.orderCode,
  customerId: orders.customerId,
  createdBy: orders.createdBy,
  status: orders.status,
  subtotal: orders.subtotal,
  discount: orders.discount,
  totalAmount: orders.totalAmount,
  paymentStatus: orders.paymentStatus,
  receivedAt: orders.receivedAt,
  estimatedDoneAt: orders.estimatedDoneAt,
  pickedUpAt: orders.pickedUpAt,
  notes: orders.notes,
  createdAt: orders.createdAt,
  updatedAt: orders.updatedAt,
  customerName: customers.name,
  customerPhone: customers.phone,
  createdByName: user.name,
};

type OrderRow = {
  id: string;
  orderCode: string;
  customerId: string;
  createdBy: string;
  status: OrderStatus;
  subtotal: string;
  discount: string;
  totalAmount: string;
  paymentStatus: PaymentStatus;
  receivedAt: Date;
  estimatedDoneAt: Date;
  pickedUpAt: Date | null;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
  customerName: string;
  customerPhone: string;
  createdByName: string;
};

async function hydrateOrders(rows: OrderRow[]): Promise<OrderDto[]> {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id);

  const [itemRows, paymentRows, logRows] = await Promise.all([
    db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, ids))
      .orderBy(asc(orderItems.createdAt), asc(orderItems.id)),
    db
      .select({
        id: payments.id,
        orderId: payments.orderId,
        amount: payments.amount,
        method: payments.method,
        receivedBy: payments.receivedBy,
        paidAt: payments.paidAt,
        notes: payments.notes,
        receivedByName: user.name,
      })
      .from(payments)
      .innerJoin(user, eq(user.id, payments.receivedBy))
      .where(inArray(payments.orderId, ids))
      .orderBy(asc(payments.paidAt), asc(payments.id)),
    db
      .select({
        id: orderStatusLogs.id,
        orderId: orderStatusLogs.orderId,
        fromStatus: orderStatusLogs.fromStatus,
        toStatus: orderStatusLogs.toStatus,
        changedBy: orderStatusLogs.changedBy,
        changedAt: orderStatusLogs.changedAt,
        changedByName: user.name,
      })
      .from(orderStatusLogs)
      .innerJoin(user, eq(user.id, orderStatusLogs.changedBy))
      .where(inArray(orderStatusLogs.orderId, ids))
      .orderBy(asc(orderStatusLogs.changedAt), asc(orderStatusLogs.id)),
  ]);

  const itemsByOrder = new Map<string, OrderItemDto[]>();
  for (const item of itemRows) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push({
      id: item.id,
      serviceId: item.serviceId,
      serviceName: item.serviceName,
      unit: item.unit,
      quantity: toNumber(item.quantity),
      unitPrice: toNumber(item.unitPrice),
      subtotal: toNumber(item.subtotal),
      notes: item.notes,
    });
    itemsByOrder.set(item.orderId, list);
  }

  const paymentsByOrder = new Map<string, PaymentDto[]>();
  for (const payment of paymentRows) {
    const list = paymentsByOrder.get(payment.orderId) ?? [];
    list.push({
      id: payment.id,
      orderId: payment.orderId,
      amount: toNumber(payment.amount),
      method: payment.method as PaymentMethod,
      receivedBy: payment.receivedBy,
      receivedByName: payment.receivedByName,
      paidAt: payment.paidAt.toISOString(),
      notes: payment.notes,
    });
    paymentsByOrder.set(payment.orderId, list);
  }

  const logsByOrder = new Map<string, OrderStatusLogDto[]>();
  for (const log of logRows) {
    const list = logsByOrder.get(log.orderId) ?? [];
    list.push({
      id: log.id,
      fromStatus: log.fromStatus as OrderStatus | null,
      toStatus: log.toStatus as OrderStatus,
      changedBy: log.changedBy,
      changedByName: log.changedByName,
      changedAt: log.changedAt.toISOString(),
    });
    logsByOrder.set(log.orderId, list);
  }

  return rows.map((row) => {
    const orderPayments = paymentsByOrder.get(row.id) ?? [];
    const paidAmount = roundMoney(
      orderPayments.reduce((sum, payment) => sum + payment.amount, 0),
    );
    const totalAmount = roundMoney(toNumber(row.totalAmount));
    return {
      id: row.id,
      orderCode: row.orderCode,
      customer: {
        id: row.customerId,
        name: row.customerName,
        phone: row.customerPhone,
      },
      createdBy: row.createdBy,
      createdByName: row.createdByName,
      status: row.status,
      subtotal: roundMoney(toNumber(row.subtotal)),
      discount: roundMoney(toNumber(row.discount)),
      totalAmount,
      paymentStatus: row.paymentStatus,
      paidAmount,
      remainingAmount: Math.max(0, roundMoney(totalAmount - paidAmount)),
      receivedAt: row.receivedAt.toISOString(),
      estimatedDoneAt: row.estimatedDoneAt.toISOString(),
      pickedUpAt: row.pickedUpAt ? row.pickedUpAt.toISOString() : null,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      items: itemsByOrder.get(row.id) ?? [],
      payments: orderPayments,
      statusLogs: logsByOrder.get(row.id) ?? [],
    };
  });
}

export async function getOrderById(id: string) {
  const [row] = await db
    .select(orderSelect)
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .innerJoin(user, eq(user.id, orders.createdBy))
    .where(eq(orders.id, id))
    .limit(1);
  if (!row) return undefined;
  const [order] = await hydrateOrders([row as OrderRow]);
  return order;
}

export async function listOrders(input: ListOrdersInput) {
  const conditions: SQL[] = [];
  if (input.status) conditions.push(eq(orders.status, input.status));
  if (input.customerId)
    conditions.push(eq(orders.customerId, input.customerId));
  if (input.date) {
    conditions.push(gte(orders.receivedAt, startOfJakartaDay(input.date)));
    conditions.push(lt(orders.receivedAt, endOfJakartaDay(input.date)));
  }
  if (input.q) {
    const pattern = `%${input.q}%`;
    const search = or(
      ilike(orders.orderCode, pattern),
      ilike(customers.name, pattern),
      ilike(customers.phone, pattern),
    );
    if (search) conditions.push(search);
  }
  const rows = await db
    .select(orderSelect)
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .innerJoin(user, eq(user.id, orders.createdBy))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(orders.receivedAt), desc(orders.id))
    .limit(input.limit + 1)
    .offset(input.offset);
  const page = rows.slice(0, input.limit);
  const data = await hydrateOrders(page as OrderRow[]);
  return {
    data,
    meta: {
      limit: input.limit,
      offset: input.offset,
      hasMore: rows.length > input.limit,
    },
  };
}

export async function createOrder(userId: string, input: CreateOrderInput) {
  const [customer] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.id, input.customerId))
    .limit(1);
  if (!customer)
    throw new HttpError(
      422,
      "CUSTOMER_NOT_FOUND",
      "Pelanggan tidak ditemukan.",
    );

  const serviceIds = [...new Set(input.items.map((item) => item.serviceId))];
  const serviceRows = await db
    .select()
    .from(services)
    .where(inArray(services.id, serviceIds));
  if (serviceRows.length !== serviceIds.length)
    throw new HttpError(
      422,
      "SERVICE_NOT_FOUND",
      "Ada layanan yang tidak ditemukan.",
    );
  const serviceMap = new Map(
    serviceRows.map((service) => [service.id, service]),
  );

  let subtotal = 0;
  let estimatedDays = 0;
  const preparedItems = input.items.map((item) => {
    const service = serviceMap.get(item.serviceId)!;
    if (!service.isActive)
      throw new HttpError(
        422,
        "SERVICE_INACTIVE",
        `Layanan ${service.name} sedang tidak aktif.`,
      );
    const quantity = Math.round(item.quantity * 100) / 100;
    const unitPrice = toNumber(service.pricePerUnit);
    const lineSubtotal = roundMoney(quantity * unitPrice);
    subtotal += lineSubtotal;
    estimatedDays = Math.max(estimatedDays, service.estimatedDays);
    return {
      serviceId: service.id,
      serviceName: service.name,
      unit: service.unit,
      quantity: String(quantity),
      unitPrice: String(unitPrice),
      subtotal: String(lineSubtotal),
      notes: item.notes ?? "",
    };
  });

  const discount = roundMoney(input.discount);
  if (discount > subtotal)
    throw new HttpError(
      422,
      "INVALID_DISCOUNT",
      "Diskon tidak boleh melebihi subtotal.",
    );
  const totalAmount = roundMoney(subtotal - discount);
  const receivedAt = new Date();
  const estimatedDoneAt = new Date(
    receivedAt.getTime() + estimatedDays * DAY_MS,
  );
  const today = jakartaDateString(receivedAt);
  const dayStart = startOfJakartaDay(today);
  const dayEnd = endOfJakartaDay(today);
  const datePart = today.slice(5).replace("-", "");

  const orderId = await db.transaction(async (tx) => {
    const [countRow] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(
        and(gte(orders.receivedAt, dayStart), lt(orders.receivedAt, dayEnd)),
      );
    let sequence = (countRow?.count ?? 0) + 1;
    let orderCode = `KLD-${datePart}-${String(sequence).padStart(3, "0")}`;
    while (true) {
      const [existing] = await tx
        .select({ id: orders.id })
        .from(orders)
        .where(eq(orders.orderCode, orderCode))
        .limit(1);
      if (!existing) break;
      sequence += 1;
      orderCode = `KLD-${datePart}-${String(sequence).padStart(3, "0")}`;
    }
    const [created] = await tx
      .insert(orders)
      .values({
        orderCode,
        customerId: input.customerId,
        createdBy: userId,
        status: "received",
        subtotal: String(subtotal),
        discount: String(discount),
        totalAmount: String(totalAmount),
        paymentStatus: "unpaid",
        receivedAt,
        estimatedDoneAt,
        notes: input.notes,
      })
      .returning({ id: orders.id });
    await tx
      .insert(orderItems)
      .values(preparedItems.map((item) => ({ ...item, orderId: created.id })));
    await tx.insert(orderStatusLogs).values({
      orderId: created.id,
      fromStatus: null,
      toStatus: "received",
      changedBy: userId,
      changedAt: receivedAt,
    });
    return created.id;
  });

  return (await getOrderById(orderId))!;
}

export async function updateOrderStatus(
  userId: string,
  orderId: string,
  status: OrderStatus,
) {
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select({ id: orders.id, status: orders.status })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    if (!current)
      throw new HttpError(404, "NOT_FOUND", "Order tidak ditemukan.");
    if (current.status === status) return;
    if (!ALLOWED_TRANSITIONS[current.status].includes(status))
      throw new HttpError(
        422,
        "INVALID_STATUS_TRANSITION",
        `Status tidak bisa diubah dari ${ORDER_STATUS_LABELS[current.status]} ke ${ORDER_STATUS_LABELS[status]}.`,
      );
    const now = new Date();
    const values: Partial<typeof orders.$inferInsert> = {
      status,
      updatedAt: now,
    };
    if (status === "picked_up") values.pickedUpAt = now;
    await tx.update(orders).set(values).where(eq(orders.id, orderId));
    await tx.insert(orderStatusLogs).values({
      orderId,
      fromStatus: current.status,
      toStatus: status,
      changedBy: userId,
      changedAt: now,
    });
  });
  return (await getOrderById(orderId))!;
}

export async function recordPayment(
  userId: string,
  orderId: string,
  input: CreatePaymentInput,
) {
  await db.transaction(async (tx) => {
    const [order] = await tx
      .select({
        id: orders.id,
        status: orders.status,
        totalAmount: orders.totalAmount,
      })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    if (!order) throw new HttpError(404, "NOT_FOUND", "Order tidak ditemukan.");
    if (order.status === "cancelled")
      throw new HttpError(422, "ORDER_CANCELLED", "Order sudah dibatalkan.");
    const [paidRow] = await tx
      .select({ paid: sql<string>`coalesce(sum(${payments.amount}), 0)::text` })
      .from(payments)
      .where(eq(payments.orderId, orderId));
    const total = roundMoney(toNumber(order.totalAmount));
    const paidBefore = roundMoney(toNumber(paidRow?.paid));
    const remaining = Math.max(0, roundMoney(total - paidBefore));
    if (remaining <= 0)
      throw new HttpError(422, "ORDER_PAID", "Order ini sudah lunas.");
    const amount = roundMoney(input.amount);
    if (amount > remaining)
      throw new HttpError(
        422,
        "OVERPAYMENT",
        `Nominal melebihi sisa tagihan (${formatRupiah(remaining)}).`,
      );
    const paidAfter = roundMoney(paidBefore + amount);
    const paymentStatus: PaymentStatus =
      paidAfter >= total ? "paid" : paidAfter > 0 ? "partial" : "unpaid";
    await tx.insert(payments).values({
      orderId,
      amount: String(amount),
      method: input.method,
      receivedBy: userId,
      notes: input.notes,
    });
    await tx
      .update(orders)
      .set({ paymentStatus, updatedAt: new Date() })
      .where(eq(orders.id, orderId));
  });
  return (await getOrderById(orderId))!;
}

function normalizeWaPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export async function getOrderReceipt(orderId: string): Promise<ReceiptDto> {
  const order = await getOrderById(orderId);
  if (!order) throw new HttpError(404, "NOT_FOUND", "Order tidak ditemukan.");
  const settings = await ensureSettings();
  const itemsText =
    order.items
      .map(
        (item) =>
          `${item.quantity} ${item.unit} ${item.serviceName}${item.notes ? ` (${item.notes})` : ""}`,
      )
      .join(", ") || "-";
  const replacements: Record<string, string> = {
    pelanggan: order.customer.name,
    outlet: settings.outletName,
    kode: order.orderCode,
    layanan: itemsText,
    total: formatRupiah(order.totalAmount),
    estimasi: formatDateId(order.estimatedDoneAt),
    status_bayar: PAYMENT_STATUS_LABELS[order.paymentStatus],
    sisa: formatRupiah(order.remainingAmount),
    alamat: settings.address,
    telepon: settings.phone,
    catatan: order.notes || "-",
  };
  let text = settings.receiptTemplate || DEFAULT_RECEIPT_TEMPLATE;
  for (const [key, value] of Object.entries(replacements))
    text = text.replaceAll(`{${key}}`, value);
  const phone = normalizeWaPhone(order.customer.phone);
  return {
    orderId,
    phone,
    text,
    whatsappUrl: phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
      : "",
  };
}

// Shared helpers for reports/dashboard.
export async function countReadyOrders() {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(and(eq(orders.status, "ready"), ne(orders.status, "cancelled")));
  return row?.count ?? 0;
}
