import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReportPeriod } from "@starter/shared/types";
import type {
  CreateCustomerInput,
  UpdateCustomerInput,
} from "@starter/shared/validators/customers";
import type {
  CreateOrderInput,
  CreatePaymentInput,
  ListOrdersInput,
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
import {
  createCustomer,
  createOrder,
  createService,
  createUser,
  getReceipt,
  recordPayment,
  updateCustomer,
  updateOrderStatus,
  updateService,
  updateSettings,
  updateUser,
} from "./api";
import {
  customerQuery,
  customersQuery,
  dashboardQuery,
  laundryKeys,
  orderQuery,
  ordersQuery,
  reportQuery,
  servicesQuery,
  settingsQuery,
  usersQuery,
} from "./queries";

export function useDashboard() {
  return useQuery(dashboardQuery());
}

export function useReport(period: ReportPeriod) {
  return useQuery(reportQuery(period));
}

export function useServices() {
  return useQuery(servicesQuery());
}

export function useCustomers(q = "") {
  return useQuery(customersQuery(q));
}

export function useCustomer(id: string) {
  return useQuery(customerQuery(id));
}

export function useOrders(params: Partial<ListOrdersInput> = {}) {
  return useQuery(ordersQuery(params));
}

export function useCustomerOrders(customerId: string) {
  return useQuery({
    ...ordersQuery({ customerId, limit: 20 }),
    enabled: Boolean(customerId),
  });
}

export function useOrder(id: string) {
  return useQuery(orderQuery(id));
}

export function useSettings() {
  return useQuery(settingsQuery());
}

export function useUsers() {
  return useQuery(usersQuery());
}

function useOrderInvalidation() {
  const queryClient = useQueryClient();
  return (orderId?: string) => {
    if (orderId)
      void queryClient.invalidateQueries({
        queryKey: laundryKeys.order(orderId),
      });
    void queryClient.invalidateQueries({
      queryKey: [...laundryKeys.all, "orders"],
    });
    void queryClient.invalidateQueries({ queryKey: laundryKeys.dashboard() });
    void queryClient.invalidateQueries({
      queryKey: [...laundryKeys.all, "report"],
    });
    void queryClient.invalidateQueries({
      queryKey: [...laundryKeys.all, "customers"],
    });
    void queryClient.invalidateQueries({
      queryKey: [...laundryKeys.all, "customer"],
    });
  };
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCustomerInput) => createCustomer(input),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [...laundryKeys.all, "customers"],
      }),
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCustomerInput }) =>
      updateCustomer(id, input),
    onSuccess: (_data, { id }) => {
      void queryClient.invalidateQueries({
        queryKey: laundryKeys.customer(id),
      });
      void queryClient.invalidateQueries({
        queryKey: [...laundryKeys.all, "customers"],
      });
    },
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  const invalidate = useOrderInvalidation();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => createOrder(input),
    onSuccess: (order) => {
      queryClient.setQueryData(laundryKeys.order(order.id), order);
      invalidate(order.id);
    },
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  const invalidate = useOrderInvalidation();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: Parameters<typeof updateOrderStatus>[1]["status"];
    }) => updateOrderStatus(id, { status }),
    onSuccess: (order) => {
      queryClient.setQueryData(laundryKeys.order(order.id), order);
      invalidate(order.id);
    },
  });
}

export function useRecordPayment() {
  const queryClient = useQueryClient();
  const invalidate = useOrderInvalidation();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CreatePaymentInput }) =>
      recordPayment(id, input),
    onSuccess: (order) => {
      queryClient.setQueryData(laundryKeys.order(order.id), order);
      invalidate(order.id);
    },
  });
}

export function useReceipt() {
  return useMutation({ mutationFn: (orderId: string) => getReceipt(orderId) });
}

export function useCreateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateServiceInput) => createService(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: laundryKeys.services() }),
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateServiceInput }) =>
      updateService(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: laundryKeys.services() }),
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateSettingsInput) => updateSettings(input),
    onSuccess: (settings) =>
      queryClient.setQueryData(laundryKeys.settings(), settings),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => createUser(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: laundryKeys.users() }),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateUserInput }) =>
      updateUser(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: laundryKeys.users() }),
  });
}
