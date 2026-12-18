import type {
  CustomerDto,
  DashboardDto,
  DataResponse,
  OrderDto,
  OutletSettingsDto,
  Paginated,
  ReceiptDto,
  ReportDto,
  ReportPeriod,
  ServiceDto,
  UserDto,
} from "@starter/shared/types";
import type {
  CreateCustomerInput,
  ListCustomersInput,
  UpdateCustomerInput,
} from "@starter/shared/validators/customers";
import type {
  CreateOrderInput,
  CreatePaymentInput,
  ListOrdersInput,
  UpdateOrderStatusInput,
} from "@starter/shared/validators/orders";
import type { UpdateSettingsInput } from "@starter/shared/validators/settings";
import type {
  CreateServiceInput,
  UpdateServiceInput,
} from "@starter/shared/validators/services";
import type {
  CreateUserInput,
  UpdateUserInput,
} from "@starter/shared/validators/users";
import { apiFetch } from "@/lib/api/client";

export function getDashboard(signal?: AbortSignal) {
  return apiFetch<DataResponse<DashboardDto>>("/api/dashboard", { signal }).then(
    (response) => response.data,
  );
}

export function getReport(
  period: ReportPeriod,
  signal?: AbortSignal,
) {
  return apiFetch<DataResponse<ReportDto>>("/api/reports", {
    query: { period },
    signal,
  }).then((response) => response.data);
}

export function listServices(signal?: AbortSignal) {
  return apiFetch<DataResponse<ServiceDto[]>>("/api/services", { signal }).then(
    (response) => response.data,
  );
}

export function createService(input: CreateServiceInput) {
  return apiFetch<DataResponse<ServiceDto>>("/api/services", {
    method: "POST",
    body: input,
  }).then((response) => response.data);
}

export function updateService(id: string, input: UpdateServiceInput) {
  return apiFetch<DataResponse<ServiceDto>>(
    `/api/services/${encodeURIComponent(id)}`,
    { method: "PATCH", body: input },
  ).then((response) => response.data);
}

export function listCustomers(
  params: Partial<ListCustomersInput> = {},
  signal?: AbortSignal,
) {
  return apiFetch<Paginated<CustomerDto>>("/api/customers", {
    query: {
      q: params.q,
      limit: params.limit ?? 100,
      offset: params.offset ?? 0,
    },
    signal,
  });
}

export function getCustomer(id: string, signal?: AbortSignal) {
  return apiFetch<DataResponse<CustomerDto>>(
    `/api/customers/${encodeURIComponent(id)}`,
    { signal },
  ).then((response) => response.data);
}

export function createCustomer(input: CreateCustomerInput) {
  return apiFetch<DataResponse<CustomerDto>>("/api/customers", {
    method: "POST",
    body: input,
  }).then((response) => response.data);
}

export function updateCustomer(id: string, input: UpdateCustomerInput) {
  return apiFetch<DataResponse<CustomerDto>>(
    `/api/customers/${encodeURIComponent(id)}`,
    { method: "PATCH", body: input },
  ).then((response) => response.data);
}

export function listOrders(
  params: Partial<ListOrdersInput> = {},
  signal?: AbortSignal,
) {
  return apiFetch<Paginated<OrderDto>>("/api/orders", {
    query: {
      q: params.q,
      status: params.status,
      customerId: params.customerId,
      date: params.date,
      limit: params.limit ?? 50,
      offset: params.offset ?? 0,
    },
    signal,
  });
}

export function getOrder(id: string, signal?: AbortSignal) {
  return apiFetch<DataResponse<OrderDto>>(
    `/api/orders/${encodeURIComponent(id)}`,
    { signal },
  ).then((response) => response.data);
}

export function createOrder(input: CreateOrderInput) {
  return apiFetch<DataResponse<OrderDto>>("/api/orders", {
    method: "POST",
    body: input,
  }).then((response) => response.data);
}

export function updateOrderStatus(
  id: string,
  input: UpdateOrderStatusInput,
) {
  return apiFetch<DataResponse<OrderDto>>(
    `/api/orders/${encodeURIComponent(id)}/status`,
    { method: "PATCH", body: input },
  ).then((response) => response.data);
}

export function recordPayment(id: string, input: CreatePaymentInput) {
  return apiFetch<DataResponse<OrderDto>>(
    `/api/orders/${encodeURIComponent(id)}/payments`,
    { method: "POST", body: input },
  ).then((response) => response.data);
}

export function getReceipt(id: string) {
  return apiFetch<DataResponse<ReceiptDto>>(
    `/api/orders/${encodeURIComponent(id)}/receipt`,
  ).then((response) => response.data);
}

export function getSettings(signal?: AbortSignal) {
  return apiFetch<DataResponse<OutletSettingsDto>>("/api/settings", {
    signal,
  }).then((response) => response.data);
}

export function updateSettings(input: UpdateSettingsInput) {
  return apiFetch<DataResponse<OutletSettingsDto>>("/api/settings", {
    method: "PATCH",
    body: input,
  }).then((response) => response.data);
}

export function listUsers(signal?: AbortSignal) {
  return apiFetch<DataResponse<UserDto[]>>("/api/users", { signal }).then(
    (response) => response.data,
  );
}

export function createUser(input: CreateUserInput) {
  return apiFetch<DataResponse<UserDto>>("/api/users", {
    method: "POST",
    body: input,
  }).then((response) => response.data);
}

export function updateUser(id: string, input: UpdateUserInput) {
  return apiFetch<DataResponse<UserDto>>(
    `/api/users/${encodeURIComponent(id)}`,
    { method: "PATCH", body: input },
  ).then((response) => response.data);
}
