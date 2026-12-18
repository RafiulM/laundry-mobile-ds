import type {
  OrderDto,
  OrderStatus,
  PaymentStatus,
} from "@starter/shared/types";

const WEEKDAYS = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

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

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Tunai",
  transfer: "Transfer",
};

export const UNIT_LABELS: Record<string, string> = {
  kg: "kg",
  pcs: "potong",
  paket: "paket",
};

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  received: "washing",
  washing: "ironing",
  ironing: "ready",
  ready: "picked_up",
};

export const ACTIVE_STATUSES: OrderStatus[] = [
  "received",
  "washing",
  "ironing",
  "ready",
];

const pad = (value: number) => String(value).padStart(2, "0");

function jakartaParts(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  const shifted = new Date(date.getTime() + 7 * 3_600_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    weekday: shifted.getUTCDay(),
  };
}

export function jakartaDateKey(value: string | Date = new Date()) {
  const p = jakartaParts(value);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function rupiah(value: number) {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const sign = rounded < 0 ? "-" : "";
  const digits = String(Math.abs(rounded)).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ".",
  );
  return `${sign}Rp ${digits}`;
}

export function rupiahCompact(value: number) {
  if (Math.abs(value) >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${String(Number(millions.toFixed(2))).replace(".", ",")} jt`;
  }
  return `${Math.round(value / 1000)} rb`;
}

export function formatDateId(value: string | Date) {
  const p = jakartaParts(value);
  return `${WEEKDAYS[p.weekday]}, ${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
}

export function formatShortDateId(value: string | Date) {
  const p = jakartaParts(value);
  return `${p.day} ${MONTHS[p.month - 1]}`;
}

export function formatTimeId(value: string | Date) {
  const p = jakartaParts(value);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

export function formatDateTimeId(value: string | Date) {
  const p = jakartaParts(value);
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year} • ${pad(p.hour)}:${pad(p.minute)}`;
}

export function formatRelativeDay(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  void todayKey;
  const p = jakartaParts(date);
  const now = jakartaParts(new Date());
  if (p.year === now.year && p.month === now.month && p.day === now.day)
    return `Hari ini • ${pad(p.hour)}:${pad(p.minute)}`;
  const yesterday = jakartaParts(new Date(Date.now() - 86_400_000));
  if (
    p.year === yesterday.year &&
    p.month === yesterday.month &&
    p.day === yesterday.day
  )
    return `Kemarin • ${pad(p.hour)}:${pad(p.minute)}`;
  return `${p.day} ${MONTHS[p.month - 1]} • ${pad(p.hour)}:${pad(p.minute)}`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function normalizeWaPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function waLink(phone: string, text?: string) {
  const normalized = normalizeWaPhone(phone);
  if (!normalized) return "";
  return text
    ? `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${normalized}`;
}

export function itemsSummary(items: OrderDto["items"]) {
  if (!items.length) return "-";
  return items
    .map((item) => `${item.quantity} ${item.unit} ${item.serviceName}`)
    .join(" · ");
}

export function orderItemCount(order: OrderDto) {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function statusChipClass(status: OrderStatus) {
  switch (status) {
    case "received":
      return "bg-secondary text-primary-strong";
    case "washing":
      return "bg-warning-soft text-warning";
    case "ironing":
      return "bg-primary-soft text-primary-strong";
    case "ready":
      return "bg-success-soft text-success";
    case "picked_up":
      return "bg-muted text-muted-foreground";
    case "cancelled":
      return "bg-destructive/10 text-destructive";
  }
}

export function paymentChipClass(status: PaymentStatus) {
  switch (status) {
    case "paid":
      return "bg-success-soft text-success";
    case "partial":
      return "bg-warning-soft text-warning";
    case "unpaid":
      return "bg-destructive/10 text-destructive";
  }
}

export function parseNumber(value: string) {
  const cleaned = value.replace(/[^\d]/g, "");
  return cleaned ? Number(cleaned) : 0;
}

export function parseQuantity(value: string) {
  const normalized = value.replace(",", ".").replace(/[^\d.]/g, "");
  const number = Number(normalized);
  return Number.isFinite(number) ? number : 0;
}
