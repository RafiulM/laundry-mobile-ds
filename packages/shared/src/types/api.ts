// The JSON contract between the API and the mobile app. Timestamps cross the wire
// as ISO strings, and money values as Rupiah numbers.

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: { field: string; message: string }[];
  };
};

export type PageMeta = { limit: number; offset: number; hasMore: boolean };

export type Paginated<T> = { data: T[]; meta: PageMeta };

export type DataResponse<T> = { data: T };

export type UserRole = "owner" | "staff";
export type ServiceUnit = "kg" | "pcs" | "paket";
export type OrderStatus =
  | "received"
  | "washing"
  | "ironing"
  | "ready"
  | "picked_up"
  | "cancelled";
export type PaymentStatus = "unpaid" | "partial" | "paid";
export type PaymentMethod = "cash" | "transfer";
export type ReportPeriod = "day" | "week" | "month";

export type UserDto = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
};

export type ServiceDto = {
  id: string;
  name: string;
  unit: ServiceUnit;
  pricePerUnit: number;
  estimatedDays: number;
  isExpress: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CustomerDto = {
  id: string;
  name: string;
  phone: string;
  address: string;
  notes: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type OrderItemDto = {
  id: string;
  serviceId: string;
  serviceName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  notes: string;
};

export type PaymentDto = {
  id: string;
  orderId: string;
  amount: number;
  method: PaymentMethod;
  receivedBy: string;
  receivedByName: string;
  paidAt: string;
  notes: string;
};

export type OrderStatusLogDto = {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  changedBy: string;
  changedByName: string;
  changedAt: string;
};

export type OrderCustomerDto = {
  id: string;
  name: string;
  phone: string;
};

export type OrderDto = {
  id: string;
  orderCode: string;
  customer: OrderCustomerDto;
  createdBy: string;
  createdByName: string;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  paidAmount: number;
  remainingAmount: number;
  receivedAt: string;
  estimatedDoneAt: string;
  pickedUpAt: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDto[];
  payments: PaymentDto[];
  statusLogs: OrderStatusLogDto[];
};

export type OutletSettingsDto = {
  id: string;
  outletName: string;
  address: string;
  phone: string;
  receiptTemplate: string;
  defaultDiscount: number;
  updatedAt: string;
};

export type DashboardDayDto = {
  date: string;
  label: string;
  shortLabel: string;
  orders: number;
  revenue: number;
};

export type DashboardDto = {
  today: {
    date: string;
    orderCount: number;
    revenue: number;
    paidAmount: number;
    unpaidAmount: number;
    unpaidCount: number;
    pickupCount: number;
  };
  week: {
    startDate: string;
    endDate: string;
    revenue: number;
    orderCount: number;
    paidAmount: number;
    unpaidAmount: number;
    unpaidCount: number;
    pickupCount: number;
    changePercent: number;
  };
  daily: DashboardDayDto[];
  recentOrders: OrderDto[];
  pickupOrders: OrderDto[];
};

export type ReportSeriesPointDto = {
  label: string;
  amount: number;
  orders: number;
};

export type ReportTopServiceDto = {
  name: string;
  count: number;
  share: number;
  revenue: number;
};

export type ReportDto = {
  period: ReportPeriod;
  label: string;
  range: string;
  revenue: number;
  orderCount: number;
  averagePerOrder: number;
  chartTitle: string;
  series: ReportSeriesPointDto[];
  topServices: ReportTopServiceDto[];
};

export type ReceiptDto = {
  orderId: string;
  phone: string;
  text: string;
  whatsappUrl: string;
};
