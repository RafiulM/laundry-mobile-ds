import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useRouter } from "expo-router";
import type { ReportPeriod } from "@starter/shared/types";
import { AppScreen, BackButton, PageHeader } from "@/components/app-shell";
import {
  Chip,
  Notice,
  Panel,
  SectionTitle,
  Segmented,
} from "@/components/ui-kit";
import { Text } from "@/components/ui/text";
import { useReport } from "@/features/laundry/hooks";
import { errorMessage } from "@/lib/api/client";
import { rupiah, rupiahCompact } from "@/lib/format";

const PERIOD_OPTIONS: Array<{ key: ReportPeriod; label: string }> = [
  { key: "day", label: "Hari ini" },
  { key: "week", label: "Minggu ini" },
  { key: "month", label: "Bulan ini" },
];

export default function ReportsScreen() {
  const router = useRouter();
  const [period, setPeriod] = useState<ReportPeriod>("week");
  const report = useReport(period);
  const data = report.data;

  const maxAmount = data
    ? Math.max(1, ...data.series.map((point) => point.amount))
    : 1;
  const maxCount = data
    ? Math.max(1, ...data.topServices.map((item) => item.count))
    : 1;

  return (
    <AppScreen
      active="more"
      refreshing={report.isRefetching}
      onRefresh={() => void report.refetch()}
    >
      <BackButton label="Lainnya" onPress={() => router.back()} />
      <PageHeader
        title="Laporan"
        subtitle="Rekap pendapatan, order, dan layanan terpopuler."
      />

      <Segmented options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />

      {report.isPending ? (
        <View className="items-center py-16">
          <ActivityIndicator className="text-primary" />
        </View>
      ) : report.error ? (
        <Notice tone="error">{errorMessage(report.error)}</Notice>
      ) : data ? (
        <>
          <View className="overflow-hidden rounded-3xl bg-primary p-4">
            <View className="absolute -right-10 -top-12 size-36 rounded-full bg-white/10" />
            <View className="absolute -bottom-14 right-10 size-28 rounded-full bg-white/10" />
            <View className="gap-2">
              <Text className="text-[11px] font-bold uppercase tracking-[1px] text-primary-foreground">
                Pendapatan
              </Text>
              <View className="gap-0.5">
                <Text className="text-[28px] font-extrabold leading-tight tracking-tight text-primary-foreground">
                  {rupiah(data.revenue)}
                </Text>
                <Text className="text-[11.5px] text-primary-foreground/85">
                  {data.range}
                </Text>
              </View>
              <View className="mt-1 flex-row gap-3 border-t border-white/20 pt-3">
                <View className="flex-1 gap-0.5">
                  <Text className="text-[10.5px] font-semibold text-primary-foreground/85">
                    Order masuk
                  </Text>
                  <Text className="text-lg font-extrabold text-primary-foreground">
                    {data.orderCount}
                  </Text>
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[10.5px] font-semibold text-primary-foreground/85">
                    Rata-rata / order
                  </Text>
                  <Text className="text-lg font-extrabold text-primary-foreground">
                    {rupiah(data.averagePerOrder)}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <Panel>
            <SectionTitle
              title={data.chartTitle}
              right={
                <Chip
                  label={data.label}
                  className="bg-muted"
                  textClassName="text-muted-foreground"
                />
              }
            />
            <View className="h-32 flex-row items-end gap-2">
              {data.series.map((point) => {
                const highlight =
                  point.amount === maxAmount && point.amount > 0;
                const barHeight = Math.max(
                  8,
                  Math.round((point.amount / maxAmount) * 84),
                );
                return (
                  <View
                    key={point.label}
                    className="flex-1 items-center justify-end gap-1"
                  >
                    <Text
                      className={`text-[9.5px] font-semibold ${
                        highlight
                          ? "text-primary-strong"
                          : "text-muted-foreground"
                      }`}
                      numberOfLines={1}
                    >
                      {point.amount > 0 ? rupiahCompact(point.amount) : "0"}
                    </Text>
                    <View
                      style={{ height: barHeight }}
                      className={`w-full max-w-8 rounded-t-md ${
                        highlight ? "bg-primary" : "bg-primary/25"
                      }`}
                    />
                    <Text
                      className="text-[9.5px] font-semibold text-muted-foreground"
                      numberOfLines={1}
                    >
                      {point.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Panel>

          <Panel>
            <SectionTitle
              title="Layanan terpopuler"
              right={
                <Text className="text-[10.5px] text-muted-foreground">
                  Berdasarkan order
                </Text>
              }
            />
            {data.topServices.length === 0 ? (
              <Text className="py-2 text-xs leading-5 text-muted-foreground">
                Belum ada layanan yang tercatat pada periode ini.
              </Text>
            ) : (
              <View className="gap-3">
                {data.topServices.map((item) => (
                  <View key={item.name} className="gap-1.5">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text
                        className="flex-1 text-[12.5px] font-semibold text-foreground"
                        numberOfLines={1}
                      >
                        {item.name}
                      </Text>
                      <Text className="text-[11px] font-bold text-foreground">
                        {item.count} order
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <View
                          className="h-full rounded-full bg-primary"
                          style={{
                            width: `${Math.max(
                              8,
                              Math.round((item.count / maxCount) * 100),
                            )}%`,
                          }}
                        />
                      </View>
                      <Text className="w-8 text-right text-[10px] text-muted-foreground">
                        {item.share}%
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </Panel>
        </>
      ) : null}
    </AppScreen>
  );
}
