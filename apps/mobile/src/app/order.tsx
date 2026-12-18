import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import type {
  CustomerDto,
  OrderDto,
  PaymentMethod,
  PaymentStatus,
  ServiceDto,
} from "@starter/shared/types";
import {
  CircleCheckBig,
  MessageCircle,
  Plus,
  Search,
  UserRound,
  X,
} from "lucide-react-native";
import { AppScreen, PageHeader } from "@/components/app-shell";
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
  useCreateCustomer,
  useCreateOrder,
  useCustomers,
  useReceipt,
  useRecordPayment,
  useServices,
} from "@/features/laundry/hooks";
import { errorMessage } from "@/lib/api/client";
import {
  PAYMENT_STATUS_LABELS,
  UNIT_LABELS,
  initials,
  parseNumber,
  parseQuantity,
  paymentChipClass,
  rupiah,
} from "@/lib/format";

type CartItem = { serviceId: string; quantity: string };

const PAYMENT_OPTIONS: Array<{ key: PaymentStatus; label: string }> = [
  { key: "unpaid", label: "Belum bayar" },
  { key: "partial", label: "Bayar sebagian" },
  { key: "paid", label: "Lunas" },
];

const METHOD_OPTIONS: Array<{ key: PaymentMethod; label: string }> = [
  { key: "cash", label: "Tunai" },
  { key: "transfer", label: "Transfer" },
];

export default function OrderScreen() {
  const router = useRouter();
  const services = useServices();
  const createOrder = useCreateOrder();
  const recordPayment = useRecordPayment();
  const receipt = useReceipt();

  const [customerQ, setCustomerQ] = useState("");
  const customers = useCustomers(customerQ);
  const createCustomer = useCreateCustomer();

  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDto | null>(
    null,
  );
  const [items, setItems] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("unpaid");
  const [payAmount, setPayAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [customerSheetOpen, setCustomerSheetOpen] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newError, setNewError] = useState("");

  const [serviceSheetOpen, setServiceSheetOpen] = useState(false);

  const [successOpen, setSuccessOpen] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<OrderDto | null>(null);
  const [paymentWarning, setPaymentWarning] = useState("");

  const serviceList = useMemo(() => services.data ?? [], [services.data]);
  const serviceMap = useMemo(
    () => new Map(serviceList.map((service) => [service.id, service])),
    [serviceList],
  );
  const activeServices = serviceList.filter((service) => service.isActive);

  const subtotal = items.reduce((sum, item) => {
    const service = serviceMap.get(item.serviceId);
    if (!service) return sum;
    return (
      sum + Math.round(parseQuantity(item.quantity) * service.pricePerUnit)
    );
  }, 0);
  const discountValue = parseNumber(discount);
  const total = Math.max(0, subtotal - discountValue);
  const maxDays = items.reduce((max, item) => {
    const service = serviceMap.get(item.serviceId);
    return Math.max(max, service?.estimatedDays ?? 0);
  }, 0);
  const payNow =
    paymentStatus === "paid"
      ? total
      : paymentStatus === "partial"
        ? parseNumber(payAmount)
        : 0;

  function openCustomerSheet() {
    setShowNewCustomer(false);
    setNewError("");
    setCustomerQ("");
    setCustomerSheetOpen(true);
  }

  function selectCustomer(customer: CustomerDto) {
    setSelectedCustomer(customer);
    setCustomerSheetOpen(false);
    setError("");
  }

  async function saveNewCustomer() {
    const name = newName.trim();
    const phone = newPhone.trim();
    if (name.length < 2) {
      setNewError("Nama pelanggan wajib diisi.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 8) {
      setNewError("Nomor WhatsApp minimal 8 digit.");
      return;
    }
    setNewError("");
    try {
      const created = await createCustomer.mutateAsync({
        name,
        phone,
        address: newAddress.trim(),
        notes: "",
      });
      setNewName("");
      setNewPhone("");
      setNewAddress("");
      setShowNewCustomer(false);
      selectCustomer(created);
    } catch (err) {
      setNewError(errorMessage(err));
    }
  }

  function addService(service: ServiceDto) {
    setItems((prev) => {
      const existing = prev.find((item) => item.serviceId === service.id);
      if (existing) {
        return prev.map((item) =>
          item.serviceId === service.id
            ? { ...item, quantity: String(parseQuantity(item.quantity) + 1) }
            : item,
        );
      }
      return [...prev, { serviceId: service.id, quantity: "1" }];
    });
    setServiceSheetOpen(false);
    setError("");
  }

  function setQuantity(serviceId: string, value: string) {
    const cleaned = value.replace(/[^\d.,]/g, "");
    setItems((prev) =>
      prev.map((item) =>
        item.serviceId === serviceId ? { ...item, quantity: cleaned } : item,
      ),
    );
    setError("");
  }

  function removeItem(serviceId: string) {
    setItems((prev) => prev.filter((item) => item.serviceId !== serviceId));
  }

  function resetForm() {
    setSelectedCustomer(null);
    setItems([]);
    setDiscount("");
    setNotes("");
    setPaymentStatus("unpaid");
    setPayAmount("");
    setMethod("cash");
    setError("");
  }

  async function submitOrder() {
    if (submitting) return;
    if (!selectedCustomer) {
      setError("Pilih pelanggan terlebih dahulu.");
      return;
    }
    if (items.length === 0) {
      setError("Tambahkan minimal satu layanan.");
      return;
    }
    if (items.some((item) => parseQuantity(item.quantity) <= 0)) {
      setError("Jumlah layanan harus lebih dari 0.");
      return;
    }
    if (discountValue > subtotal) {
      setError("Diskon tidak boleh melebihi subtotal.");
      return;
    }
    if (total <= 0) {
      setError("Total order harus lebih dari 0.");
      return;
    }
    if (paymentStatus === "partial") {
      if (payNow <= 0) {
        setError("Masukkan nominal DP lebih dari 0.");
        return;
      }
      if (payNow >= total) {
        setError(
          "Nominal DP harus kurang dari total. Pilih Lunas untuk bayar penuh.",
        );
        return;
      }
    }
    setError("");
    setSubmitting(true);
    try {
      let order = await createOrder.mutateAsync({
        customerId: selectedCustomer.id,
        items: items.map((item) => ({
          serviceId: item.serviceId,
          quantity: parseQuantity(item.quantity),
          notes: "",
        })),
        discount: discountValue,
        notes: notes.trim(),
      });
      let warning = "";
      if (payNow > 0) {
        try {
          order = await recordPayment.mutateAsync({
            id: order.id,
            input: {
              amount: payNow,
              method,
              notes: "Pembayaran saat order dibuat",
            },
          });
        } catch (err) {
          warning = errorMessage(err);
        }
      }
      setCreatedOrder(order);
      setPaymentWarning(warning);
      setSuccessOpen(true);
      resetForm();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function sendCreatedReceipt() {
    if (!createdOrder) return;
    try {
      const result = await receipt.mutateAsync(createdOrder.id);
      if (result.whatsappUrl) void Linking.openURL(result.whatsappUrl);
    } catch (err) {
      setPaymentWarning(errorMessage(err));
    }
  }

  function closeSuccess() {
    setSuccessOpen(false);
    setCreatedOrder(null);
    setPaymentWarning("");
  }

  return (
    <AppScreen active="order">
      <PageHeader
        title="Catat Order Baru"
        subtitle="Pilih pelanggan, tambah layanan, total dihitung otomatis."
      />

      <Panel>
        <SectionTitle
          title="Pelanggan"
          right={
            selectedCustomer ? (
              <Pressable
                onPress={openCustomerSheet}
                accessibilityRole="button"
                className="rounded-lg px-2 py-1 active:bg-muted"
              >
                <Text className="text-[11px] font-bold text-primary-strong">
                  Ganti
                </Text>
              </Pressable>
            ) : undefined
          }
        />
        {selectedCustomer ? (
          <View className="flex-row items-center gap-3 rounded-xl border border-border bg-muted p-3">
            <View className="size-9 items-center justify-center rounded-full bg-primary-soft">
              <Text className="text-xs font-extrabold text-primary-strong">
                {initials(selectedCustomer.name)}
              </Text>
            </View>
            <View className="flex-1 gap-0.5">
              <Text
                className="text-sm font-bold text-foreground"
                numberOfLines={1}
              >
                {selectedCustomer.name}
              </Text>
              <Text className="text-[11px] text-muted-foreground">
                {selectedCustomer.phone}
              </Text>
            </View>
            <Chip
              label={`${selectedCustomer.orderCount} order`}
              className="bg-card"
              textClassName="text-muted-foreground"
            />
          </View>
        ) : (
          <AppButton
            title="Pilih pelanggan"
            variant="outline"
            icon={UserRound}
            onPress={openCustomerSheet}
            testID="choose-customer"
          />
        )}
      </Panel>

      <Panel>
        <SectionTitle
          title="Layanan"
          right={
            <Pressable
              onPress={() => setServiceSheetOpen(true)}
              accessibilityRole="button"
              className="flex-row items-center gap-1 rounded-full bg-primary-soft px-3 py-1.5 active:opacity-80"
            >
              <Icon as={Plus} size={13} className="text-primary-strong" />
              <Text className="text-[11px] font-bold text-primary-strong">
                Tambah layanan
              </Text>
            </Pressable>
          }
        />

        {items.length === 0 ? (
          <View className="items-center gap-2 rounded-xl border border-dashed border-input p-4">
            <Text className="text-xs text-muted-foreground">
              Belum ada layanan dipilih.
            </Text>
            <AppButton
              title="Pilih layanan"
              variant="soft"
              size="sm"
              icon={Plus}
              onPress={() => setServiceSheetOpen(true)}
            />
          </View>
        ) : (
          <View className="gap-2">
            {items.map((item) => {
              const service = serviceMap.get(item.serviceId);
              if (!service) return null;
              const lineSubtotal = Math.round(
                parseQuantity(item.quantity) * service.pricePerUnit,
              );
              return (
                <View
                  key={item.serviceId}
                  className="flex-row items-center gap-2 rounded-xl border border-border bg-muted p-2.5"
                >
                  <View className="flex-1 gap-0.5">
                    <View className="flex-row items-center gap-1">
                      <Text
                        className="shrink text-xs font-bold text-foreground"
                        numberOfLines={1}
                      >
                        {service.name}
                      </Text>
                      {service.isExpress ? (
                        <Chip
                          label="Ekspres"
                          className="bg-warning-soft"
                          textClassName="text-warning"
                        />
                      ) : null}
                    </View>
                    <Text className="text-[10.5px] text-muted-foreground">
                      {rupiah(service.pricePerUnit)} /{" "}
                      {UNIT_LABELS[service.unit]} • {rupiah(lineSubtotal)}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1">
                    <TextInput
                      value={item.quantity}
                      onChangeText={(value) =>
                        setQuantity(item.serviceId, value)
                      }
                      keyboardType="decimal-pad"
                      accessibilityLabel={`Jumlah ${service.name}`}
                      className="h-9 w-14 rounded-lg border border-border bg-card text-center text-sm font-bold text-foreground"
                    />
                    <Text className="text-[10.5px] text-muted-foreground">
                      {UNIT_LABELS[service.unit]}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => removeItem(item.serviceId)}
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus ${service.name}`}
                    className="size-7 items-center justify-center rounded-full active:bg-border"
                  >
                    <Icon as={X} size={14} className="text-muted-foreground" />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}

        <View className="gap-1 border-t border-border pt-2">
          <View className="flex-row justify-between">
            <Text className="text-xs text-muted-foreground">Subtotal</Text>
            <Text className="text-sm font-bold text-foreground">
              {rupiah(subtotal)}
            </Text>
          </View>
          {items.length > 0 ? (
            <Text className="text-[10.5px] text-muted-foreground">
              Estimasi selesai {maxDays} hari dari sekarang
            </Text>
          ) : null}
        </View>
      </Panel>

      <Panel>
        <SectionTitle title="Pembayaran" />
        <View className="flex-row gap-2">
          <Field
            className="flex-1"
            label="Diskon (Rp)"
            labelId="order-discount"
            value={discount}
            onChangeText={(value) => {
              setDiscount(value.replace(/[^\d]/g, ""));
              setError("");
            }}
            keyboardType="numeric"
            placeholder="0"
            editable={!submitting}
          />
          <View className="flex-1 justify-end rounded-xl border border-border bg-muted px-3 py-2.5">
            <Text className="text-[10px] font-semibold text-muted-foreground">
              Total bayar
            </Text>
            <Text className="text-base font-extrabold text-primary-strong">
              {rupiah(total)}
            </Text>
          </View>
        </View>

        <View className="gap-1.5">
          <Text className="text-xs font-semibold text-muted-foreground">
            Status pembayaran
          </Text>
          <Segmented
            options={PAYMENT_OPTIONS}
            value={paymentStatus}
            onChange={(value) => {
              setPaymentStatus(value);
              setError("");
            }}
          />
        </View>

        {paymentStatus === "partial" ? (
          <View className="gap-2">
            <Field
              label="Nominal DP"
              labelId="order-dp"
              value={payAmount}
              onChangeText={(value) => {
                setPayAmount(value.replace(/[^\d]/g, ""));
                setError("");
              }}
              keyboardType="numeric"
              placeholder="10000"
              hint={`Sisa setelah DP: ${rupiah(Math.max(0, total - payNow))}`}
              editable={!submitting}
            />
          </View>
        ) : null}

        {paymentStatus !== "unpaid" ? (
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
        ) : null}

        <Field
          label="Catatan (opsional)"
          labelId="order-notes"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={2}
          placeholder="Contoh: pisahkan baju putih"
          editable={!submitting}
        />

        {error ? <Notice tone="error">{error}</Notice> : null}

        <AppButton
          title="Simpan Order"
          size="lg"
          loading={submitting}
          onPress={submitOrder}
          testID="save-order"
        />
      </Panel>

      {/* Pilih pelanggan */}
      <Sheet
        visible={customerSheetOpen}
        title="Pilih pelanggan"
        subtitle="Cari nama atau nomor HP, atau tambah pelanggan baru."
        onClose={() => setCustomerSheetOpen(false)}
      >
        <View className="flex-row items-center gap-2 rounded-xl border border-border bg-card px-3">
          <Icon as={Search} size={16} className="text-muted-foreground" />
          <TextInput
            value={customerQ}
            onChangeText={setCustomerQ}
            placeholder="Cari nama atau nomor HP"
            placeholderTextColor="#557077"
            className="flex-1 bg-transparent py-2.5 text-sm text-foreground"
            autoCapitalize="none"
          />
        </View>

        {showNewCustomer ? (
          <View className="gap-3 rounded-2xl border border-border bg-muted p-3">
            <SectionTitle title="Pelanggan baru" />
            <Field
              label="Nama pelanggan"
              labelId="quick-customer-name"
              value={newName}
              onChangeText={(value) => {
                setNewName(value);
                setNewError("");
              }}
              placeholder="Contoh: Dewi Lestari"
              editable={!createCustomer.isPending}
            />
            <Field
              label="Nomor WhatsApp"
              labelId="quick-customer-phone"
              value={newPhone}
              onChangeText={(value) => {
                setNewPhone(value);
                setNewError("");
              }}
              keyboardType="phone-pad"
              placeholder="0812-3456-7890"
              editable={!createCustomer.isPending}
            />
            <Field
              label="Alamat (opsional)"
              labelId="quick-customer-address"
              value={newAddress}
              onChangeText={setNewAddress}
              placeholder="Jl. Melati No. 8, Depok"
              editable={!createCustomer.isPending}
            />
            {newError ? <Notice tone="error">{newError}</Notice> : null}
            <View className="flex-row gap-2">
              <AppButton
                title="Batal"
                variant="outline"
                size="sm"
                onPress={() => setShowNewCustomer(false)}
                className="flex-1"
              />
              <AppButton
                title="Simpan & pilih"
                size="sm"
                loading={createCustomer.isPending}
                onPress={saveNewCustomer}
                className="flex-1"
              />
            </View>
          </View>
        ) : (
          <AppButton
            title="Tambah pelanggan baru"
            variant="outline"
            icon={Plus}
            onPress={() => {
              setNewError("");
              setShowNewCustomer(true);
            }}
          />
        )}

        {customers.isPending ? (
          <View className="items-center py-4">
            <ActivityIndicator className="text-primary" />
          </View>
        ) : customers.error ? (
          <Notice tone="error">{errorMessage(customers.error)}</Notice>
        ) : (
          <View className="gap-2">
            {(customers.data?.data ?? []).map((customer) => (
              <Pressable
                key={customer.id}
                onPress={() => selectCustomer(customer)}
                accessibilityRole="button"
                className="flex-row items-center gap-3 rounded-xl border border-border bg-card p-3 active:bg-muted"
              >
                <View className="size-8 items-center justify-center rounded-full bg-primary-soft">
                  <Text className="text-[10.5px] font-extrabold text-primary-strong">
                    {initials(customer.name)}
                  </Text>
                </View>
                <View className="flex-1 gap-0.5">
                  <Text
                    className="text-xs font-bold text-foreground"
                    numberOfLines={1}
                  >
                    {customer.name}
                  </Text>
                  <Text className="text-[10.5px] text-muted-foreground">
                    {customer.phone}
                  </Text>
                </View>
                {selectedCustomer?.id === customer.id ? (
                  <Chip
                    label="Dipilih"
                    className="bg-primary-soft"
                    textClassName="text-primary-strong"
                  />
                ) : null}
              </Pressable>
            ))}
            {(customers.data?.data.length ?? 0) === 0 ? (
              <Text className="py-2 text-center text-xs text-muted-foreground">
                Pelanggan tidak ditemukan.
              </Text>
            ) : null}
          </View>
        )}
      </Sheet>

      {/* Pilih layanan */}
      <Sheet
        visible={serviceSheetOpen}
        title="Pilih layanan"
        subtitle="Hanya layanan aktif yang bisa dipilih untuk order baru."
        onClose={() => setServiceSheetOpen(false)}
      >
        {services.isPending ? (
          <View className="items-center py-6">
            <ActivityIndicator className="text-primary" />
          </View>
        ) : services.error ? (
          <Notice tone="error">{errorMessage(services.error)}</Notice>
        ) : activeServices.length === 0 ? (
          <Text className="py-4 text-xs text-muted-foreground">
            Belum ada layanan aktif. Pemilik outlet bisa mengaktifkannya di menu
            Layanan & Harga.
          </Text>
        ) : (
          <View className="gap-2">
            {activeServices.map((service) => {
              const existing = items.find(
                (item) => item.serviceId === service.id,
              );
              return (
                <Pressable
                  key={service.id}
                  onPress={() => addService(service)}
                  accessibilityRole="button"
                  className="flex-row items-center gap-3 rounded-xl border border-border bg-card p-3 active:bg-muted"
                >
                  <View className="flex-1 gap-0.5">
                    <View className="flex-row items-center gap-1.5">
                      <Text className="shrink text-xs font-bold text-foreground">
                        {service.name}
                      </Text>
                      {service.isExpress ? (
                        <Chip
                          label="Ekspres"
                          className="bg-warning-soft"
                          textClassName="text-warning"
                        />
                      ) : null}
                    </View>
                    <Text className="text-[10.5px] text-muted-foreground">
                      {rupiah(service.pricePerUnit)} /{" "}
                      {UNIT_LABELS[service.unit]} • {service.estimatedDays} hari
                    </Text>
                  </View>
                  {existing ? (
                    <Chip
                      label={`${parseQuantity(existing.quantity)} dipilih`}
                      className="bg-primary-soft"
                      textClassName="text-primary-strong"
                    />
                  ) : null}
                  <Icon as={Plus} size={16} className="text-primary-strong" />
                </Pressable>
              );
            })}
          </View>
        )}
      </Sheet>

      {/* Sukses */}
      <Sheet
        visible={successOpen}
        title="Order berhasil disimpan"
        subtitle={
          createdOrder ? `Kode order ${createdOrder.orderCode}` : undefined
        }
        onClose={closeSuccess}
      >
        {createdOrder ? (
          <>
            <View className="flex-row items-center gap-3 rounded-xl bg-success-soft p-3">
              <Icon as={CircleCheckBig} size={20} className="text-success" />
              <View className="flex-1 gap-0.5">
                <Text className="text-sm font-extrabold text-foreground">
                  {rupiah(createdOrder.totalAmount)}
                </Text>
                <Text className="text-[11px] text-muted-foreground">
                  {createdOrder.customer.name} • {createdOrder.items.length}{" "}
                  layanan
                </Text>
              </View>
              <Chip
                label={PAYMENT_STATUS_LABELS[createdOrder.paymentStatus]}
                className={paymentChipClass(createdOrder.paymentStatus)}
                textClassName={
                  paymentChipClass(createdOrder.paymentStatus).split(" ")[1]
                }
              />
            </View>

            {paymentWarning ? (
              <Notice tone="error">
                Order tersimpan, tetapi pembayaran belum tercatat:{" "}
                {paymentWarning}
              </Notice>
            ) : null}

            <AppButton
              title="Kirim nota WhatsApp"
              variant="success"
              icon={MessageCircle}
              loading={receipt.isPending}
              onPress={() => void sendCreatedReceipt()}
              testID="send-receipt"
            />
            <AppButton
              title="Lihat detail order"
              variant="outline"
              onPress={() => {
                const orderId = createdOrder.id;
                closeSuccess();
                router.push(`/order/${orderId}`);
              }}
            />
            <AppButton
              title="Order baru"
              variant="ghost"
              onPress={closeSuccess}
            />
          </>
        ) : null}
      </Sheet>
    </AppScreen>
  );
}
