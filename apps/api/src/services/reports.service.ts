import { and, desc, eq, gte, inArray, lt, ne, sql } from "drizzle-orm";
import type {
  DashboardDto,
  DashboardDayDto,
  ReportDto,
  ReportSeriesPointDto,
  ReportTopServiceDto,
} from "@starter/shared/types";
import type { ReportQueryInput } from "@starter/shared/validators/reports";
import { db } from "../db";
import { orderItems, orders, payments } from "../db/schema";
import {
  DAY_MS,
  addDaysToDateString,
  endOfJakartaDay,
  formatDateStringId,
  formatShortDateId,
  jakartaDateString,
  monthRange,
  startOfJakartaDay,
  startOfJakartaWeek,
  weekdayShort,
} from "../lib/dates";
import { HttpError } from "../lib/http-error";
import { roundMoney, toNumber } from "../lib/money";
import { countReadyOrders, listOrders } from "./orders.service";

type OrderFact = {
  id: string;
  totalAmount: string;
  receivedAt: Date;
};

function jakartaHour(date: Date) {
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).getUTCHours();
}

function jakartaDayOfMonth(date: Date) {
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).getUTCDate();
}

async function fetchOrderFacts(start: Date, endExclusive: Date) {
  return (await db
    .select({
      id: orders.id,
      totalAmount: orders.totalAmount,
      receivedAt: orders.receivedAt,
    })
    .from(orders)
    .where(
      and(
        gte(orders.receivedAt, start),
        lt(orders.receivedAt, endExclusive),
        ne(orders.status, "cancelled"),
      ),
    )) as OrderFact[];
}

async function fetchPaidByOrder(orderIds: string[]) {
  if (!orderIds.length) return new Map<string, number>();
  const rows = await db
    .select({ orderId: payments.orderId, amount: payments.amount })
    .from(payments)
    .where(inArray(payments.orderId, orderIds));
  const map = new Map<string, number>();
  for (const row of rows)
    map.set(row.orderId, (map.get(row.orderId) ?? 0) + toNumber(row.amount));
  return map;
}

function summarizePeriod(facts: OrderFact[], paidByOrder: Map<string, number>) {
  let revenue = 0;
  let paidAmount = 0;
  let unpaidAmount = 0;
  let unpaidCount = 0;
  for (const fact of facts) {
    const total = roundMoney(toNumber(fact.totalAmount));
    const paid = roundMoney(paidByOrder.get(fact.id) ?? 0);
    revenue += total;
    paidAmount += paid;
    const remaining = Math.max(0, roundMoney(total - paid));
    unpaidAmount += remaining;
    if (remaining > 0) unpaidCount += 1;
  }
  return {
    orderCount: facts.length,
    revenue: roundMoney(revenue),
    paidAmount: roundMoney(paidAmount),
    unpaidAmount: roundMoney(unpaidAmount),
    unpaidCount,
  };
}

export async function getDashboard(): Promise<DashboardDto> {
  const todayDate = jakartaDateString();
  const weekStart = startOfJakartaWeek(todayDate);
  const weekEnd = addDaysToDateString(weekStart, 6);
  const weekStartDate = startOfJakartaDay(weekStart);
  const weekEndDate = endOfJakartaDay(weekEnd);
  const previousWeekStart = addDaysToDateString(weekStart, -7);

  const [weekFacts, previousRows] = await Promise.all([
    fetchOrderFacts(weekStartDate, weekEndDate),
    db
      .select({
        revenue: sql<string>`coalesce(sum(${orders.totalAmount}), 0)::text`,
      })
      .from(orders)
      .where(
        and(
          gte(orders.receivedAt, startOfJakartaDay(previousWeekStart)),
          lt(orders.receivedAt, weekStartDate),
          ne(orders.status, "cancelled"),
        ),
      ),
  ]);

  const paidByOrder = await fetchPaidByOrder(weekFacts.map((fact) => fact.id));
  const todayFacts = weekFacts.filter(
    (fact) => jakartaDateString(fact.receivedAt) === todayDate,
  );
  const todaySummary = summarizePeriod(todayFacts, paidByOrder);
  const weekSummary = summarizePeriod(weekFacts, paidByOrder);
  const pickupCount = await countReadyOrders();

  const previousRevenue = toNumber(previousRows[0]?.revenue);
  const changePercent =
    previousRevenue > 0
      ? Math.round(
          ((weekSummary.revenue - previousRevenue) / previousRevenue) * 100,
        )
      : weekSummary.revenue > 0
        ? 100
        : 0;

  const daily: DashboardDayDto[] = [];
  for (let index = 0; index < 7; index += 1) {
    const date = addDaysToDateString(weekStart, index);
    const dayFacts = weekFacts.filter(
      (fact) => jakartaDateString(fact.receivedAt) === date,
    );
    daily.push({
      date,
      label: weekdayShort(date),
      shortLabel: weekdayShort(date),
      orders: dayFacts.length,
      revenue: roundMoney(
        dayFacts.reduce((sum, fact) => sum + toNumber(fact.totalAmount), 0),
      ),
    });
  }

  const [recent, pickupOrders] = await Promise.all([
    listOrders({ limit: 5, offset: 0 }),
    listOrders({ status: "ready", limit: 20, offset: 0 }),
  ]);

  return {
    today: { date: todayDate, ...todaySummary, pickupCount },
    week: {
      startDate: weekStart,
      endDate: weekEnd,
      ...weekSummary,
      pickupCount,
      changePercent,
    },
    daily,
    recentOrders: recent.data,
    pickupOrders: pickupOrders.data,
  };
}

export async function getReport(input: ReportQueryInput): Promise<ReportDto> {
  const today = jakartaDateString();
  const anchor = input.date ?? today;
  if (Number.isNaN(Date.parse(`${anchor}T00:00:00+07:00`)))
    throw new HttpError(422, "INVALID_DATE", "Tanggal laporan tidak valid.");

  let startDateString: string;
  let endExclusiveString: string;
  let label: string;
  let range: string;
  let chartTitle: string;
  let series: ReportSeriesPointDto[];

  if (input.period === "day") {
    startDateString = anchor;
    endExclusiveString = addDaysToDateString(anchor, 1);
    label = anchor === today ? "Hari ini" : formatDateStringId(anchor);
    range = formatDateStringId(anchor);
    chartTitle = "Omzet per 2 jam";
    const buckets = ["00–06", "06–12", "12–18", "18–24"];
    series = buckets.map((bucket) => ({ label: bucket, amount: 0, orders: 0 }));
    const facts = await fetchOrderFacts(
      startOfJakartaDay(startDateString),
      endOfJakartaDay(startDateString),
    );
    for (const fact of facts) {
      const bucket = Math.min(3, Math.floor(jakartaHour(fact.receivedAt) / 6));
      series[bucket].amount += toNumber(fact.totalAmount);
      series[bucket].orders += 1;
    }
  } else if (input.period === "week") {
    startDateString = startOfJakartaWeek(anchor);
    endExclusiveString = addDaysToDateString(startDateString, 7);
    const endInclusive = addDaysToDateString(startDateString, 6);
    const currentWeekStart = startOfJakartaWeek(today);
    label = startDateString === currentWeekStart ? "Minggu ini" : "Minggu";
    range = `${formatShortDateId(startDateString)}–${formatShortDateId(endInclusive)}`;
    chartTitle = "Omzet harian";
    series = Array.from({ length: 7 }, (_, index) => {
      const date = addDaysToDateString(startDateString, index);
      return { label: weekdayShort(date), amount: 0, orders: 0 };
    });
    const facts = await fetchOrderFacts(
      startOfJakartaDay(startDateString),
      endOfJakartaDay(endInclusive),
    );
    for (const fact of facts) {
      const date = jakartaDateString(fact.receivedAt);
      const index = Math.round(
        (Date.parse(`${date}T00:00:00Z`) -
          Date.parse(`${startDateString}T00:00:00Z`)) /
          DAY_MS,
      );
      if (index >= 0 && index < 7) {
        series[index].amount += toNumber(fact.totalAmount);
        series[index].orders += 1;
      }
    }
  } else {
    const month = monthRange(anchor);
    startDateString = month.start;
    endExclusiveString = month.endExclusive;
    const currentMonth = jakartaDateString().slice(0, 7);
    label =
      startDateString.slice(0, 7) === currentMonth ? "Bulan ini" : "Bulan";
    range = `${formatShortDateId(startDateString)}–${formatShortDateId(addDaysToDateString(endExclusiveString, -1))}`;
    chartTitle = "Omzet per minggu";
    const weekCount = Math.ceil(month.daysInMonth / 7);
    series = Array.from({ length: weekCount }, (_, index) => ({
      label: `Minggu ${index + 1}`,
      amount: 0,
      orders: 0,
    }));
    const facts = await fetchOrderFacts(
      startOfJakartaDay(startDateString),
      startOfJakartaDay(endExclusiveString),
    );
    for (const fact of facts) {
      const index = Math.min(
        weekCount - 1,
        Math.floor((jakartaDayOfMonth(fact.receivedAt) - 1) / 7),
      );
      series[index].amount += toNumber(fact.totalAmount);
      series[index].orders += 1;
    }
  }

  const facts = await fetchOrderFacts(
    startOfJakartaDay(startDateString),
    startOfJakartaDay(endExclusiveString),
  );
  const revenue = roundMoney(
    facts.reduce((sum, fact) => sum + toNumber(fact.totalAmount), 0),
  );
  const orderCount = facts.length;
  const averagePerOrder = orderCount ? roundMoney(revenue / orderCount) : 0;

  const topRows = await db
    .select({
      name: orderItems.serviceName,
      count: sql<number>`count(*)::int`,
      revenue: sql<string>`coalesce(sum(${orderItems.subtotal}), 0)::text`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(
      and(
        gte(orders.receivedAt, startOfJakartaDay(startDateString)),
        lt(orders.receivedAt, startOfJakartaDay(endExclusiveString)),
        ne(orders.status, "cancelled"),
      ),
    )
    .groupBy(orderItems.serviceName)
    .orderBy(desc(sql`count(*)`), desc(sql`sum(${orderItems.subtotal})`))
    .limit(5);
  const totalTopCount = topRows.reduce(
    (sum, row) => sum + Number(row.count),
    0,
  );
  const topServices: ReportTopServiceDto[] = topRows.map((row) => ({
    name: row.name,
    count: Number(row.count),
    share: totalTopCount
      ? Math.round((Number(row.count) / totalTopCount) * 100)
      : 0,
    revenue: roundMoney(toNumber(row.revenue)),
  }));

  return {
    period: input.period,
    label,
    range,
    revenue,
    orderCount,
    averagePerOrder,
    chartTitle,
    series: series.map((point) => ({
      ...point,
      amount: roundMoney(point.amount),
    })),
    topServices,
  };
}
