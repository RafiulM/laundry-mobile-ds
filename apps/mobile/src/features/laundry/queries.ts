import {
  keepPreviousData,
  queryOptions,
} from "@tanstack/react-query";
import type { ReportPeriod } from "@starter/shared/types";
import type { ListOrdersInput } from "@starter/shared/validators/orders";
import {
  getCustomer,
  getDashboard,
  getOrder,
  getReport,
  getSettings,
  listCustomers,
  listOrders,
  listServices,
  listUsers,
} from "./api";

export const laundryKeys = {
  all: ["laundry"] as const,
  dashboard: () => [...laundryKeys.all, "dashboard"] as const,
  report: (period: ReportPeriod) =>
    [...laundryKeys.all, "report", period] as const,
  services: () => [...laundryKeys.all, "services"] as const,
  customers: (q: string) =>
    [...laundryKeys.all, "customers", q] as const,
  customer: (id: string) => [...laundryKeys.all, "customer", id] as const,
  orders: (params: Partial<ListOrdersInput>) =>
    [...laundryKeys.all, "orders", params] as const,
  order: (id: string) => [...laundryKeys.all, "order", id] as const,
  settings: () => [...laundryKeys.all, "settings"] as const,
  users: () => [...laundryKeys.all, "users"] as const,
};

export function dashboardQuery() {
  return queryOptions({
    queryKey: laundryKeys.dashboard(),
    queryFn: ({ signal }) => getDashboard(signal),
  });
}

export function reportQuery(period: ReportPeriod) {
  return queryOptions({
    queryKey: laundryKeys.report(period),
    queryFn: ({ signal }) => getReport(period, signal),
  });
}

export function servicesQuery() {
  return queryOptions({
    queryKey: laundryKeys.services(),
    queryFn: ({ signal }) => listServices(signal),
  });
}

export function customersQuery(q = "") {
  return queryOptions({
    queryKey: laundryKeys.customers(q),
    queryFn: ({ signal }) => listCustomers({ q, limit: 100 }, signal),
    placeholderData: keepPreviousData,
  });
}

export function customerQuery(id: string) {
  return queryOptions({
    queryKey: laundryKeys.customer(id),
    queryFn: ({ signal }) => getCustomer(id, signal),
    enabled: Boolean(id),
  });
}

export function ordersQuery(params: Partial<ListOrdersInput> = {}) {
  return queryOptions({
    queryKey: laundryKeys.orders(params),
    queryFn: ({ signal }) => listOrders(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function orderQuery(id: string) {
  return queryOptions({
    queryKey: laundryKeys.order(id),
    queryFn: ({ signal }) => getOrder(id, signal),
    enabled: Boolean(id),
  });
}

export function settingsQuery() {
  return queryOptions({
    queryKey: laundryKeys.settings(),
    queryFn: ({ signal }) => getSettings(signal),
  });
}

export function usersQuery() {
  return queryOptions({
    queryKey: laundryKeys.users(),
    queryFn: ({ signal }) => listUsers(signal),
  });
}
