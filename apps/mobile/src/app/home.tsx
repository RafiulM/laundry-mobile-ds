import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import type { OrderDto } from "@starter/shared/types";
import { AppScreen, PageHeader } from "@/components/app-shell";
import {
  Chip,
  Notice,
  Panel,
  SectionTitle,
} from "@/components/ui-kit";
import { OrderCard } from "@/features/laundry/components/order-card";
import { Text } from "@/components/ui/text";
import {
  useDashboard,
  useSettings,
} from "@/features/laundry/hooks";
import { authClient } from "@/lib/auth-client";
import { errorMessage } from "@/lib/api/client";
import {
  formatDateId,
  formatShortDateId,
  rupiah,
  rupiahCompact,
} from "@/lib/format";

type OrderTab = "pickup" | "recent";

export default function HomeScreen() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const dashboard = useDashboard();
  const settings = useSettings();
  const [selectedDate, setSelectedDate] = useState("");
  const [tab, setTab] = useState<OrderTab>("pickup");

  const data = dashboard.data;
  const maxDaily = data
    ? Math.max(1, ...data.daily.map((day) => day.revenue))
    : 1;
  const selectedDay = data
    ? data.daily.find((day) => day.date === selectedDate) ??
      data.daily.find((day) => day.date === data.today.date) ??
      data.daily[data.daily.length - 1]
    : undefined;

  const firstName = session?.user.name?.split(" ")[0] ?? "Pemilik";
  const list: OrderDto[] = data
    ? tab === "pickup"
      ? data.pickupOrders
      : data.recentOrders
    : [];

  return (
    <AppScreen
      active="home"
      refreshing={dashboard.isRefetching}
      onRefresh={() => void dashboard.refetch()}
    >
      <PageHeader
        eyebrow={settings.data ? settings.data.outletName : "Ringkasan"}
        title={`Halo, ${firstName} 👋`}
        subtitle="Ringkasan outlet minggu ini."
      />

      {dashboard.isPending ? (
        <View className="items-center py-16">
          <ActivityIndicator className="text-primary" />
        </View>
      ) : dashboard.error ? (
        <Notice tone="error">{errorMessage(dashboard.error)}</Notice>
      ) : data ? (
        <>
          <View className="overflow-hidden rounded-3xl bg-primary p-4">
            <View className="absolute -right-12 -top-16 size-40 rounded-full bg-white/10" />
            <View className="absolute -bottom-16 left-24 size-28 rounded-full bg-white/10" />
            <View className="gap-3">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-[11px] font-bold uppercase tracking-[1px] text-primary-foreground">
                  Omzet minggu ini
                </Text>
                <Chip
                  label={`${data.week.changePercent >= 0 ? "+" : ""}${data.week.changePercent}% vs lalu`}
                  className="bg-white/15"
                  textClassName="text-primary-foreground"
                />
              </View>
              <View className="gap-1">
                <Text className="text-[30px] font-extrabold leading-tight tracking-tight text-primary-foreground">
                  {rupiah(data.week.revenue)}
                </Text>
                <Text className="text-[11.5px] text-primary-foreground/85">
                  {data.week.orderCount} order masuk · {data.today.orderCount}{" "}
                  order hari ini
                </Text>
              </View>
              <View className="flex-row gap-3 border-t border-white/20 pt-3">
                <View className="flex-1 gap-0.5">
                  <Text className="text-[10.5px] font-semibold text-primary-foreground/85">
                    Siap diambil
                  </Text>
                  <Text className="text-lg font-extrabold text-primary-foreground">
                    {data.week.pickupCount} order
                  </Text>
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[10.5px] font-semibold text-primary-foreground/85">
                    Belum dibayar
                  </Text>
                  <Text className="text-lg font-extrabold text-primary-foreground">
                    {rupiah(data.week.unpaidAmount)}
                  </Text>
                  <Text className="text-[10px] text-primary-foreground/80">
                    {data.week.unpaidCount} order
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <Panel>
            <SectionTitle
              title="Ringkasan hari ini"
              right={
                <Text className="text-[10.5px] font-semibold text-muted-foreground">
                  {formatDateId(data.today.date)}
                </Text>
              }
            />
            <View className="flex-row gap-2">
              <View className="flex-1 gap-2">
                <View className="gap-0.5 rounded-xl bg-muted p-3">
                  <Text className="text-[10.5px] font-semibold text-muted-foreground">
                    Order masuk
                  </Text>
                  <Text className="text-lg font-extrabold text-foreground">
                    {data.today.orderCount} order
                  </Text>
                </View>
                <View className="gap-0.5 rounded-xl bg-success-soft p-3">
                  <Text className="text-[10.5px] font-semibold text-muted-foreground">
                    Sudah dibayar
                  </Text>
                  <Text className="text-sm font-extrabold text-success">
                    {rupiah(data.today.paidAmount)}
                  </Text>
                </View>
              </View>
              <View className="flex-1 gap-2">
                <View className="gap-0.5 rounded-xl bg-muted p-3">
                  <Text className="text-[10.5px] font-semibold text-muted-foreground">
                    Total transaksi
                  </Text>
                  <Text className="text-sm font-extrabold text-foreground">
                    {rupiah(data.today.revenue)}
                  </Text>
                </View>
                <View className="gap-0.5 rounded-xl bg-warning-soft p-3">
                  <Text className="text-[10.5px] font-semibold text-muted-foreground">
                    Belum dibayar
                  </Text>
                  <Text className="text-sm font-extrabold text-warning">
                    {rupiah(data.today.unpaidAmount)}
                  </Text>
                  <Text className="text-[10px] text-muted-foreground">
                    {data.today.unpaidCount} order
                  </Text>
                </View>
              </View>
            </View>
          </Panel>

          <Panel>
            <SectionTitle
              title="Omzet harian"
              right={
                selectedDay ? (
                  <Text className="text-[10.5px] font-semibold text-primary-strong">
                    {formatDateId(selectedDay.date)}
                  </Text>
                ) : undefined
              }
            />
            <View className="flex-row items-center gap-2">
              <Text className="text-xs font-bold text-foreground">
                {selectedDay ? rupiah(selectedDay.revenue) : "-"}
              </Text>
              <Text className="text-[10.5px] text-muted-foreground">
                {selectedDay ? `${selectedDay.orders} order` : ""}
              </Text>
            </View>
            <View className="h-28 flex-row items-end gap-2">
              {data.daily.map((day) => {
                const active = selectedDay?.date === day.date;
                const barHeight = Math.max(
                  8,
                  Math.round((day.revenue / maxDaily) * 72),
                );
                return (
                  <Pressable
                    key={day.date}
                    onPress={() => setSelectedDate(day.date)}
                    accessibilityRole="button"
                    accessibilityLabel={`${day.shortLabel}, ${day.orders} order`}
                    className="flex-1 items-center justify-end gap-1 py-0.5"
                  >
                    <Text
                      className={`text-[9.5px] font-semibold ${
                        active ? "text-primary-strong" : "text-muted-foreground"
                      }`}
                      numberOfLines={1}
                    >
                      {day.revenue > 0 ? rupiahCompact(day.revenue) : "0"}
                    </Text>
                    <View
                      style={{ height: barHeight }}
                      className={`w-full max-w-7 rounded-t-md ${
                        active ? "bg-primary" : "bg-primary/25"
                      }`}
                    />
                    <Text
                      className={`text-[10px] font-semibold ${
                        active ? "text-primary-strong" : "text-muted-foreground"
                      }`}
                    >
                      {day.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Panel>

          <Panel>
            <SectionTitle title="Order" />
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => setTab("pickup")}
                accessibilityRole="button"
                accessibilityState={{ selected: tab === "pickup" }}
                className={`rounded-full px-3 py-1.5 ${
                  tab === "pickup"
                    ? "bg-primary"
                    : "border border-border bg-card"
                }`}
              >
                <Text
                  className={`text-[11px] font-bold ${
                    tab === "pickup"
                      ? "text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Siap diambil ({data.pickupOrders.length})
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTab("recent")}
                accessibilityRole="button"
                accessibilityState={{ selected: tab === "recent" }}
                className={`rounded-full px-3 py-1.5 ${
                  tab === "recent"
                    ? "bg-primary"
                    : "border border-border bg-card"
                }`}
              >
                <Text
                  className={`text-[11px] font-bold ${
                    tab === "recent"
                      ? "text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Terbaru
                </Text>
              </Pressable>
            </View>
            {list.length === 0 ? (
              <Text className="py-2 text-xs leading-5 text-muted-foreground">
                {tab === "pickup"
                  ? "Tidak ada order yang menunggu diambil."
                  : "Belum ada order masuk."}
              </Text>
            ) : (
              <View className="gap-2">
                {list.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onPress={() => router.push(`/order/${order.id}`)}
                  />
                ))}
              </View>
            )}
            <Text className="text-[10.5px] text-muted-foreground">
              Periode {formatShortDateId(data.week.startDate)}–
              {formatShortDateId(data.week.endDate)}
            </Text>
          </Panel>
        </>
      ) : null}
    </AppScreen>
  );
}
