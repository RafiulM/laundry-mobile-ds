import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ChevronRight,
  MessageCircle,
  Pencil,
  Plus,
  Search,
} from "lucide-react-native";
import { AppScreen, PageHeader } from "@/components/app-shell";
import {
  AppButton,
  Field,
  Notice,
  SectionTitle,
  Sheet,
} from "@/components/ui-kit";
import { OrderCard } from "@/features/laundry/components/order-card";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  useCreateCustomer,
  useCustomer,
  useCustomerOrders,
  useCustomers,
  useUpdateCustomer,
} from "@/features/laundry/hooks";
import { errorMessage } from "@/lib/api/client";
import { formatShortDateId, initials, rupiah, waLink } from "@/lib/format";

export default function CustomersScreen() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const customers = useCustomers(q);
  const create = useCreateCustomer();
  const update = useUpdateCustomer();

  const [addOpen, setAddOpen] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedId, setSelectedId] = useState("");

  const customer = useCustomer(selectedId);
  const customerOrders = useCustomerOrders(selectedId);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const list = customers.data?.data ?? [];
  const saving = create.isPending || update.isPending;

  function openAdd() {
    setEditingId("");
    setName("");
    setPhone("");
    setAddress("");
    setNotes("");
    setFormError("");
    setAddOpen(true);
  }

  function openEdit(customer: {
    id: string;
    name: string;
    phone: string;
    address: string;
    notes: string;
  }) {
    setEditingId(customer.id);
    setName(customer.name);
    setPhone(customer.phone);
    setAddress(customer.address);
    setNotes(customer.notes);
    setFormError("");
    setSelectedId("");
    setAddOpen(true);
  }

  async function saveCustomer() {
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    if (cleanName.length < 2) {
      setFormError("Nama pelanggan wajib diisi.");
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 8) {
      setFormError("Nomor WhatsApp minimal 8 digit.");
      return;
    }
    setFormError("");
    try {
      if (editingId) {
        await update.mutateAsync({
          id: editingId,
          input: {
            name: cleanName,
            phone: cleanPhone,
            address: address.trim(),
            notes: notes.trim(),
          },
        });
        setAddOpen(false);
        setNotice(`${cleanName} berhasil diperbarui.`);
      } else {
        const created = await create.mutateAsync({
          name: cleanName,
          phone: cleanPhone,
          address: address.trim(),
          notes: notes.trim(),
        });
        setAddOpen(false);
        setNotice(`${created.name} ditambahkan ke daftar pelanggan.`);
      }
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  const profile = customer.data;

  return (
    <AppScreen
      active="customers"
      refreshing={customers.isRefetching}
      onRefresh={() => void customers.refetch()}
    >
      <PageHeader
        title="Pelanggan"
        subtitle="Simpan kontak dan lihat riwayat order pelanggan."
        right={
          <AppButton
            title="Tambah"
            size="sm"
            icon={Plus}
            onPress={openAdd}
            testID="add-customer"
          />
        }
      />

      <View className="flex-row items-center gap-2 rounded-xl border border-border bg-card px-3">
        <Icon as={Search} size={16} className="text-muted-foreground" />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Cari nama atau nomor HP"
          placeholderTextColor="#557077"
          className="flex-1 bg-transparent py-2.5 text-sm text-foreground"
          autoCapitalize="none"
          returnKeyType="search"
        />
      </View>

      {notice ? <Notice tone="success">{notice}</Notice> : null}

      {customers.isPending ? (
        <View className="items-center py-10">
          <ActivityIndicator className="text-primary" />
        </View>
      ) : customers.error ? (
        <Notice tone="error">{errorMessage(customers.error)}</Notice>
      ) : list.length === 0 ? (
        <View className="items-center gap-2 py-10">
          <Text className="text-sm font-semibold text-foreground">
            {q ? "Pelanggan tidak ditemukan." : "Belum ada pelanggan."}
          </Text>
          <Text className="text-center text-xs leading-5 text-muted-foreground">
            {q
              ? "Coba kata kunci lain atau tambah pelanggan baru."
              : "Tambahkan pelanggan pertamamu lewat tombol Tambah."}
          </Text>
        </View>
      ) : (
        <View className="gap-2.5">
          {list.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => setSelectedId(item.id)}
              accessibilityRole="button"
              className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3.5 active:bg-muted"
            >
              <View className="size-10 items-center justify-center rounded-full bg-primary-soft">
                <Text className="text-xs font-extrabold text-primary-strong">
                  {initials(item.name)}
                </Text>
              </View>
              <View className="flex-1 gap-0.5">
                <Text
                  className="text-sm font-bold text-foreground"
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <Text
                  className="text-[11px] text-muted-foreground"
                  numberOfLines={1}
                >
                  {item.phone} • {item.orderCount} order
                </Text>
                <Text className="text-[10.5px] text-muted-foreground">
                  {item.lastOrderAt
                    ? `Terakhir ${formatShortDateId(item.lastOrderAt)}`
                    : "Belum pernah order"}
                </Text>
              </View>
              <View className="items-end gap-1">
                <Text className="text-xs font-extrabold text-foreground">
                  {rupiah(item.totalSpent)}
                </Text>
                <Icon
                  as={ChevronRight}
                  size={15}
                  className="text-muted-foreground"
                />
              </View>
            </Pressable>
          ))}
        </View>
      )}

      <Sheet
        visible={addOpen}
        title={editingId ? "Edit pelanggan" : "Tambah pelanggan"}
        subtitle={
          editingId
            ? "Perbarui kontak, alamat, atau catatan pelanggan."
            : "Cukup nama dan nomor WhatsApp."
        }
        onClose={() => setAddOpen(false)}
      >
        <Field
          label="Nama pelanggan"
          labelId="customer-name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setFormError("");
          }}
          placeholder="Contoh: Dewi Lestari"
          editable={!saving}
        />
        <Field
          label="Nomor WhatsApp"
          labelId="customer-phone"
          value={phone}
          onChangeText={(value) => {
            setPhone(value);
            setFormError("");
          }}
          keyboardType="phone-pad"
          placeholder="0812-3456-7890"
          editable={!saving}
        />
        <Field
          label="Alamat (opsional)"
          labelId="customer-address"
          value={address}
          onChangeText={setAddress}
          multiline
          numberOfLines={2}
          placeholder="Jl. Melati No. 8, Depok"
          editable={!saving}
        />
        <Field
          label="Catatan (opsional)"
          labelId="customer-notes"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={2}
          placeholder="Contoh: pisahkan baju putih"
          editable={!saving}
        />
        {formError ? <Notice tone="error">{formError}</Notice> : null}
        <AppButton
          title={editingId ? "Simpan perubahan" : "Simpan pelanggan"}
          onPress={saveCustomer}
          loading={create.isPending || update.isPending}
          testID="save-customer"
        />
      </Sheet>

      <Sheet
        visible={Boolean(selectedId)}
        title={profile?.name ?? "Profil pelanggan"}
        subtitle={profile ? profile.phone : "Memuat data pelanggan…"}
        onClose={() => setSelectedId("")}
      >
        {customer.isPending ? (
          <View className="items-center py-8">
            <ActivityIndicator className="text-primary" />
          </View>
        ) : customer.error ? (
          <Notice tone="error">{errorMessage(customer.error)}</Notice>
        ) : profile ? (
          <>
            <View className="flex-row items-center gap-2">
              <AppButton
                title="Chat WhatsApp"
                variant="success"
                size="sm"
                icon={MessageCircle}
                onPress={() => {
                  const link = waLink(
                    profile.phone,
                    `Halo ${profile.name}, terima kasih sudah laundry di Kelola Laundry.`,
                  );
                  if (link) void Linking.openURL(link);
                }}
                className="flex-1"
              />
              <AppButton
                title="Edit"
                variant="outline"
                size="sm"
                icon={Pencil}
                onPress={() => openEdit(profile)}
              />
            </View>

            <View className="gap-2 rounded-xl border border-border bg-muted p-3">
              <View className="gap-0.5">
                <Text className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Alamat
                </Text>
                <Text className="text-xs leading-5 text-foreground">
                  {profile.address || "-"}
                </Text>
              </View>
              <View className="gap-0.5">
                <Text className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Catatan
                </Text>
                <Text className="text-xs leading-5 text-foreground">
                  {profile.notes || "-"}
                </Text>
              </View>
              <View className="flex-row justify-between border-t border-border pt-2">
                <Text className="text-xs font-semibold text-muted-foreground">
                  Total belanja
                </Text>
                <Text className="text-xs font-extrabold text-foreground">
                  {rupiah(profile.totalSpent)}
                </Text>
              </View>
            </View>

            <SectionTitle title="Riwayat order" />
            {customerOrders.isPending ? (
              <View className="items-center py-5">
                <ActivityIndicator className="text-primary" />
              </View>
            ) : customerOrders.error ? (
              <Notice tone="error">{errorMessage(customerOrders.error)}</Notice>
            ) : (customerOrders.data?.data.length ?? 0) === 0 ? (
              <Text className="py-2 text-xs text-muted-foreground">
                Pelanggan ini belum punya order.
              </Text>
            ) : (
              <View className="gap-2">
                {customerOrders.data?.data.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onPress={() => {
                      setSelectedId("");
                      router.push(`/order/${order.id}`);
                    }}
                  />
                ))}
              </View>
            )}
          </>
        ) : null}
      </Sheet>
    </AppScreen>
  );
}
