import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import type { OrderDto, OrderStatus } from "@starter/shared/types";
import { MessageCircle, Search } from "lucide-react-native";
import { AppScreen, PageHeader } from "@/components/app-shell";
import { AppButton, Notice } from "@/components/ui-kit";
import { OrderCard } from "@/features/laundry/components/order-card";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  useOrders,
  useReceipt,
  useUpdateOrderStatus,
} from "@/features/laundry/hooks";
import { errorMessage } from "@/lib/api/client";
import {
  ACTIVE_STATUSES,
  NEXT_STATUS,
  ORDER_STATUS_LABELS,
  jakartaDateKey,
} from "@/lib/format";

type FilterKey = "active" | OrderStatus | "done";
type DateFilterKey = "all" | "today" | "yesterday" | "week";

const DATE_FILTERS: Array<{ key: DateFilterKey; label: string }> = [
  { key: "all", label: "Semua tanggal" },
  { key: "today", label: "Hari ini" },
  { key: "yesterday", label: "Kemarin" },
  { key: "week", label: "7 hari" },
];

const TODAY_KEY = jakartaDateKey(new Date());
const YESTERDAY_KEY = jakartaDateKey(new Date(Date.now() - 86_400_000));
const SEVEN_DAYS_AGO_KEY = jakartaDateKey(new Date(Date.now() - 6 * 86_400_000));

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: "active", label: "Aktif" },
  { key: "received", label: "Diterima" },
  { key: "washing", label: "Dicuci" },
  { key: "ironing", label: "Disetrika" },
  { key: "ready", label: "Siap diambil" },
  { key: "done", label: "Selesai" },
];

export default function QueueScreen() {
  const router = useRouter();
  const orders = useOrders({ limit: 100 });
  const updateStatus = useUpdateOrderStatus();
  const receipt = useReceipt();
  const [filter, setFilter] = useState<FilterKey>("active");
  const [dateFilter, setDateFilter] = useState<DateFilterKey>("all");
  const [q, setQ] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const all = orders.data?.data ?? [];

  function matchesFilter(order: OrderDto, key: FilterKey) {
    if (key === "active") return ACTIVE_STATUSES.includes(order.status);
    if (key === "done")
      return order.status === "picked_up" || order.status === "cancelled";
    return order.status === key;
  }

  function matchesDate(order: OrderDto) {
    if (dateFilter === "all") return true;
    const key = jakartaDateKey(order.receivedAt);
    if (dateFilter === "today") return key === TODAY_KEY;
    if (dateFilter === "yesterday") return key === YESTERDAY_KEY;
    return key >= SEVEN_DAYS_AGO_KEY && key <= TODAY_KEY;
  }

  function countFor(key: FilterKey) {
    return all.filter((order) => matchesFilter(order, key) && matchesDate(order)).length;
  }

  const query = q.trim().toLowerCase();
  const list = all
    .filter((order) => matchesFilter(order, filter) && matchesDate(order))
    .filter((order) => {
      if (!query) return true;
      return (
        order.orderCode.toLowerCase().includes(query) ||
        order.customer.name.toLowerCase().includes(query) ||
        order.customer.phone.toLowerCase().includes(query)
      );
    });

  async function advance(order: OrderDto) {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    setError("");
    setNotice("");
    try {
      await updateStatus.mutateAsync({ id: order.id, status: next });
      setNotice(
        next === "ready"
          ? `${order.orderCode} siap diambil. Kirim nota ke pelanggan lewat tombol Nota.`
          : `${order.orderCode} sekarang ${ORDER_STATUS_LABELS[next]}.`,
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function sendReceipt(orderId: string) {
    setError("");
    setNotice("");
    try {
      const data = await receipt.mutateAsync(orderId);
      if (data.whatsappUrl) void Linking.openURL(data.whatsappUrl);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <AppScreen
      active="queue"
      refreshing={orders.isRefetching}
      onRefresh={() => void orders.refetch()}
    >
      <PageHeader
        title="Antrian Cucian"
        subtitle="Naikkan status bertahap sampai cucian diambil."
      />

      <View className="flex-row items-center gap-2 rounded-xl border border-border bg-card px-3">
        <Icon as={Search} size={16} className="text-muted-foreground" />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Cari kode, nama, atau nomor HP"
          placeholderTextColor="#557077"
          className="flex-1 bg-transparent py-2.5 text-sm text-foreground"
          autoCapitalize="none"
          returnKeyType="search"
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2 pr-4"
      >
        {FILTERS.map((item) => {
          const selected = filter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              className={`flex-row items-center gap-1 rounded-full px-3 py-1.5 ${
                selected
                  ? "bg-primary"
                  : "border border-border bg-card"
              }`}
            >
              <Text
                className={`text-[11px] font-bold ${
                  selected ? "text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {item.label} ({countFor(item.key)})
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2 pr-4"
      >
        {DATE_FILTERS.map((item) => {
          const selected = dateFilter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setDateFilter(item.key)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              className={`rounded-full px-3 py-1.5 ${
                selected
                  ? "bg-primary-soft"
                  : "border border-border bg-card"
              }`}
            >
              <Text
                className={`text-[10.5px] font-semibold ${
                  selected ? "text-primary-strong" : "text-muted-foreground"
                }`}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      {orders.isPending ? (
        <View className="items-center py-10">
          <ActivityIndicator className="text-primary" />
        </View>
      ) : orders.error ? (
        <Notice tone="error">{errorMessage(orders.error)}</Notice>
      ) : list.length === 0 ? (
        <View className="items-center gap-1 py-10">
          <Text className="text-sm font-semibold text-foreground">
            Tidak ada order di antrian ini.
          </Text>
          <Text className="text-center text-xs leading-5 text-muted-foreground">
            {query
              ? "Coba kata kunci lain."
              : "Order baru akan muncul di sini setelah dicatat."}
          </Text>
        </View>
      ) : (
        <View className="gap-2.5">
          {list.map((order) => {
            const next = NEXT_STATUS[order.status];
            const updating =
              updateStatus.isPending && updateStatus.variables?.id === order.id;
            const sending =
              receipt.isPending && receipt.variables === order.id;
            const hasFooter =
              Boolean(next) || order.status === "ready";
            return (
              <OrderCard
                key={order.id}
                order={order}
                onPress={() => router.push(`/order/${order.id}`)}
                footer={
                  hasFooter ? (
                    <View className="flex-row gap-2">
                      {next ? (
                        <AppButton
                          title={
                            next === "picked_up"
                              ? "Tandai diambil"
                              : `Naikkan ke ${ORDER_STATUS_LABELS[next]}`
                          }
                          size="sm"
                          variant={next === "ready" ? "success" : "soft"}
                          loading={updating}
                          onPress={() => void advance(order)}
                          className="flex-1"
                        />
                      ) : null}
                      {order.status === "ready" ? (
                        <AppButton
                          title="Nota"
                          size="sm"
                          variant="outline"
                          icon={MessageCircle}
                          loading={sending}
                          onPress={() => void sendReceipt(order.id)}
                        />
                      ) : null}
                    </View>
                  ) : undefined
                }
              />
            );
          })}
        </View>
      )}
    </AppScreen>
  );
}
