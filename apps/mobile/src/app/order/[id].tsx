import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import {
  Banknote,
  CalendarDays,
  MessageCircle,
  Phone,
  X,
} from "lucide-react-native";
import type { PaymentMethod } from "@starter/shared/types";
import { DetailHeader } from "@/components/app-shell";
import {
  AppButton,
  Chip,
  Field,
  Notice,
  Panel,
  SectionTitle,
  Segmented,
  Sheet,
} from "@/components/ui-kit";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  useOrder,
  useReceipt,
  useRecordPayment,
  useUpdateOrderStatus,
} from "@/features/laundry/hooks";
import { errorMessage } from "@/lib/api/client";
import {
  NEXT_STATUS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatDateTimeId,
  parseNumber,
  paymentChipClass,
  rupiah,
  statusChipClass,
} from "@/lib/format";

const METHOD_OPTIONS: Array<{ key: PaymentMethod; label: string }> = [
  { key: "cash", label: "Tunai" },
  { key: "transfer", label: "Transfer" },
];

export default function OrderDetailScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : (params.id ?? "");
  const order = useOrder(id);
  const updateStatus = useUpdateOrderStatus();
  const recordPayment = useRecordPayment();
  const receipt = useReceipt();

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [payNotes, setPayNotes] = useState("");
  const [payError, setPayError] = useState("");

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const data = order.data;
  const next = data ? NEXT_STATUS[data.status] : undefined;
  const canPay =
    data && data.status !== "cancelled" && data.remainingAmount > 0;
  const canCancel =
    data && data.status !== "picked_up" && data.status !== "cancelled";

  async function advance() {
    if (!data || !next) return;
    setError("");
    setNotice("");
    try {
      await updateStatus.mutateAsync({ id: data.id, status: next });
      setNotice(
        next === "ready"
          ? `${data.orderCode} siap diambil. Kamu bisa mengirim nota ke pelanggan.`
          : next === "picked_up"
            ? `${data.orderCode} sudah diambil. Order ditutup.`
            : `Status diubah ke ${ORDER_STATUS_LABELS[next]}.`,
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function confirmCancel() {
    if (!data) return;
    Alert.alert(
      "Batalkan order?",
      `Order ${data.orderCode} akan ditandai dibatalkan dan tidak dihitung di omzet.`,
      [
        { text: "Tidak", style: "cancel" },
        {
          text: "Batalkan order",
          style: "destructive",
          onPress: () => {
            void (async () => {
              setError("");
              try {
                await updateStatus.mutateAsync({
                  id: data.id,
                  status: "cancelled",
                });
                setNotice(`${data.orderCode} dibatalkan.`);
              } catch (err) {
                setError(errorMessage(err));
              }
            })();
          },
        },
      ],
    );
  }

  async function sendReceipt() {
    if (!data) return;
    setError("");
    try {
      const result = await receipt.mutateAsync(data.id);
      if (result.whatsappUrl) void Linking.openURL(result.whatsappUrl);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function openPayment() {
    if (!data) return;
    setAmount(String(Math.round(data.remainingAmount)));
    setMethod("cash");
    setPayNotes("");
    setPayError("");
    setPayOpen(true);
  }

  async function submitPayment() {
    if (!data) return;
    const value = parseNumber(amount);
    if (value <= 0) {
      setPayError("Nominal pembayaran harus lebih dari 0.");
      return;
    }
    if (value > data.remainingAmount) {
      setPayError(
        `Nominal melebihi sisa tagihan (${rupiah(data.remainingAmount)}).`,
      );
      return;
    }
    setPayError("");
    try {
      await recordPayment.mutateAsync({
        id: data.id,
        input: { amount: value, method, notes: payNotes.trim() },
      });
      setPayOpen(false);
      setNotice(`Pembayaran ${rupiah(value)} dicatat.`);
    } catch (err) {
      setPayError(errorMessage(err));
    }
  }

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <DetailHeader title={data ? `Order ${data.orderCode}` : "Detail Order"} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-3 p-4 pb-8"
        keyboardShouldPersistTaps="handled"
      >
        {order.isPending ? (
          <View className="items-center py-16">
            <ActivityIndicator className="text-primary" />
          </View>
        ) : order.error ? (
          <Notice tone="error">{errorMessage(order.error)}</Notice>
        ) : data ? (
          <>
            {notice ? <Notice tone="success">{notice}</Notice> : null}
            {error ? <Notice tone="error">{error}</Notice> : null}

            <Panel>
              <View className="flex-row items-start justify-between gap-2">
                <View className="flex-1 gap-1">
                  <Text className="text-[11px] font-bold tracking-wide text-muted-foreground">
                    {data.orderCode}
                  </Text>
                  <Text className="text-lg font-extrabold tracking-tight text-foreground">
                    {data.customer.name}
                  </Text>
                </View>
                <Chip
                  label={ORDER_STATUS_LABELS[data.status]}
                  className={statusChipClass(data.status)}
                  textClassName={statusChipClass(data.status).split(" ")[1]}
                />
              </View>

              <View className="gap-2 rounded-xl border border-border bg-muted p-3">
                <View className="flex-row items-center gap-2">
                  <Icon
                    as={Phone}
                    size={13}
                    className="text-muted-foreground"
                  />
                  <Text className="text-xs text-foreground">
                    {data.customer.phone}
                  </Text>
                </View>
                <View className="flex-row items-start gap-2">
                  <Icon
                    as={CalendarDays}
                    size={13}
                    className="mt-0.5 text-muted-foreground"
                  />
                  <View className="flex-1 gap-0.5">
                    <Text className="text-[11px] text-muted-foreground">
                      Diterima {formatDateTimeId(data.receivedAt)} • dicatat{" "}
                      {data.createdByName}
                    </Text>
                    <Text className="text-[11px] font-semibold text-foreground">
                      Estimasi selesai {formatDateTimeId(data.estimatedDoneAt)}
                    </Text>
                    {data.pickedUpAt ? (
                      <Text className="text-[11px] text-success">
                        Diambil {formatDateTimeId(data.pickedUpAt)}
                      </Text>
                    ) : null}
                  </View>
                </View>
                {data.notes ? (
                  <Text className="border-t border-border pt-2 text-[11px] leading-4 text-muted-foreground">
                    Catatan: {data.notes}
                  </Text>
                ) : null}
              </View>

              <View className="gap-1.5 border-t border-border pt-2">
                <SectionTitle title="Layanan" />
                {data.items.map((item) => (
                  <View
                    key={item.id}
                    className="flex-row items-start justify-between gap-2"
                  >
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-foreground">
                        {item.serviceName}
                      </Text>
                      <Text className="text-[10.5px] text-muted-foreground">
                        {item.quantity} {item.unit} × {rupiah(item.unitPrice)}
                        {item.notes ? ` • ${item.notes}` : ""}
                      </Text>
                    </View>
                    <Text className="text-xs font-bold text-foreground">
                      {rupiah(item.subtotal)}
                    </Text>
                  </View>
                ))}
              </View>

              <View className="gap-1 border-t border-border pt-2">
                <View className="flex-row justify-between">
                  <Text className="text-[11px] text-muted-foreground">
                    Subtotal
                  </Text>
                  <Text className="text-[11px] font-semibold text-foreground">
                    {rupiah(data.subtotal)}
                  </Text>
                </View>
                {data.discount > 0 ? (
                  <View className="flex-row justify-between">
                    <Text className="text-[11px] text-muted-foreground">
                      Diskon
                    </Text>
                    <Text className="text-[11px] font-semibold text-destructive">
                      -{rupiah(data.discount)}
                    </Text>
                  </View>
                ) : null}
                <View className="flex-row justify-between">
                  <Text className="text-xs font-bold text-foreground">
                    Total
                  </Text>
                  <Text className="text-sm font-extrabold text-foreground">
                    {rupiah(data.totalAmount)}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-[11px] text-muted-foreground">
                    Sudah dibayar
                  </Text>
                  <Text className="text-[11px] font-semibold text-success">
                    {rupiah(data.paidAmount)}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-[11px] text-muted-foreground">
                    Sisa tagihan
                  </Text>
                  <Text className="text-[11px] font-bold text-foreground">
                    {rupiah(data.remainingAmount)}
                  </Text>
                </View>
                <Chip
                  label={PAYMENT_STATUS_LABELS[data.paymentStatus]}
                  className={`mt-1 ${paymentChipClass(data.paymentStatus)}`}
                  textClassName={
                    paymentChipClass(data.paymentStatus).split(" ")[1]
                  }
                />
              </View>
            </Panel>

            <Panel>
              <SectionTitle title="Aksi" />
              <View className="gap-2">
                {next ? (
                  <AppButton
                    title={
                      next === "picked_up"
                        ? "Tandai sudah diambil"
                        : `Naikkan ke ${ORDER_STATUS_LABELS[next]}`
                    }
                    variant={
                      next === "ready" || next === "picked_up"
                        ? "success"
                        : "primary"
                    }
                    icon={next === "picked_up" ? X : undefined}
                    loading={updateStatus.isPending}
                    onPress={() => void advance()}
                  />
                ) : null}
                {data.status !== "cancelled" ? (
                  <AppButton
                    title="Kirim nota WhatsApp"
                    variant="success"
                    icon={MessageCircle}
                    loading={receipt.isPending}
                    onPress={() => void sendReceipt()}
                  />
                ) : null}
                {canPay ? (
                  <AppButton
                    title="Catat pembayaran"
                    variant="outline"
                    icon={Banknote}
                    onPress={openPayment}
                  />
                ) : null}
                {canCancel ? (
                  <AppButton
                    title="Batalkan order"
                    variant="danger"
                    loading={
                      updateStatus.isPending &&
                      updateStatus.variables?.status === "cancelled"
                    }
                    onPress={confirmCancel}
                  />
                ) : null}
              </View>
            </Panel>

            {data.payments.length > 0 ? (
              <Panel>
                <SectionTitle title="Riwayat pembayaran" />
                {data.payments.map((payment) => (
                  <View
                    key={payment.id}
                    className="flex-row items-start justify-between gap-2 border-b border-border pb-2 last:border-b-0 last:pb-0"
                  >
                    <View className="flex-1 gap-0.5">
                      <Text className="text-xs font-bold text-foreground">
                        {rupiah(payment.amount)} •{" "}
                        {PAYMENT_METHOD_LABELS[payment.method]}
                      </Text>
                      <Text className="text-[10.5px] text-muted-foreground">
                        {formatDateTimeId(payment.paidAt)} • diterima{" "}
                        {payment.receivedByName}
                      </Text>
                      {payment.notes ? (
                        <Text className="text-[10.5px] text-muted-foreground">
                          {payment.notes}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </Panel>
            ) : null}

            <Panel>
              <SectionTitle title="Riwayat status" />
              {[...data.statusLogs].reverse().map((log, index) => (
                <View key={log.id} className="flex-row gap-2.5">
                  <View className="items-center">
                    <View
                      className={`mt-1 size-2.5 rounded-full ${
                        index === 0 ? "bg-primary" : "bg-input"
                      }`}
                    />
                    {index < data.statusLogs.length - 1 ? (
                      <View className="my-0.5 h-6 w-px bg-border" />
                    ) : null}
                  </View>
                  <View className="flex-1 pb-1">
                    <Text className="text-xs font-bold text-foreground">
                      {ORDER_STATUS_LABELS[log.toStatus]}
                    </Text>
                    <Text className="text-[10.5px] text-muted-foreground">
                      {formatDateTimeId(log.changedAt)} • {log.changedByName}
                    </Text>
                  </View>
                </View>
              ))}
            </Panel>
          </>
        ) : null}
      </ScrollView>

      <Sheet
        visible={payOpen}
        title="Catat pembayaran"
        subtitle={
          data ? `Sisa tagihan ${rupiah(data.remainingAmount)}` : undefined
        }
        onClose={() => setPayOpen(false)}
      >
        <Field
          label="Nominal"
          labelId="payment-amount"
          value={amount}
          onChangeText={(value) => {
            setAmount(value.replace(/[^\d]/g, ""));
            setPayError("");
          }}
          keyboardType="numeric"
          placeholder="10000"
          editable={!recordPayment.isPending}
        />
        <View className="gap-1.5">
          <Text className="text-xs font-semibold text-muted-foreground">
            Metode pembayaran
          </Text>
          <Segmented
            options={METHOD_OPTIONS}
            value={method}
            onChange={setMethod}
          />
        </View>
        <Field
          label="Catatan (opsional)"
          labelId="payment-notes"
          value={payNotes}
          onChangeText={setPayNotes}
          placeholder="Contoh: DP via transfer"
          editable={!recordPayment.isPending}
        />
        {payError ? <Notice tone="error">{payError}</Notice> : null}
        <AppButton
          title="Simpan pembayaran"
          onPress={submitPayment}
          loading={recordPayment.isPending}
          testID="save-payment"
        />
        {data && data.paymentStatus !== "paid" ? (
          <AppButton
            title={`Bayar lunas (${rupiah(data.remainingAmount)})`}
            variant="outline"
            onPress={() => {
              setAmount(String(Math.round(data.remainingAmount)));
              setPayError("");
            }}
            size="sm"
          />
        ) : null}
      </Sheet>
    </View>
  );
}
