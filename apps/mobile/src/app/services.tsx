import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { Pencil, Plus, Tags } from "lucide-react-native";
import type { ServiceDto, ServiceUnit } from "@starter/shared/types";
import { AppScreen, BackButton, PageHeader } from "@/components/app-shell";
import {
  AppButton,
  Chip,
  Field,
  Notice,
  Segmented,
  Sheet,
  ToggleSwitch,
} from "@/components/ui-kit";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  useCreateService,
  useServices,
  useUpdateService,
} from "@/features/laundry/hooks";
import { errorMessage } from "@/lib/api/client";
import { UNIT_LABELS, parseNumber, rupiah } from "@/lib/format";

const UNIT_OPTIONS: Array<{ key: ServiceUnit; label: string }> = [
  { key: "kg", label: "kg" },
  { key: "pcs", label: "potong" },
  { key: "paket", label: "paket" },
];

export default function ServicesScreen() {
  const router = useRouter();
  const services = useServices();
  const create = useCreateService();
  const update = useUpdateService();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceDto | null>(null);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState<ServiceUnit>("kg");
  const [price, setPrice] = useState("");
  const [days, setDays] = useState("2");
  const [isExpress, setIsExpress] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const list = services.data ?? [];
  const activeCount = list.filter((item) => item.isActive).length;
  const pending = create.isPending || update.isPending;

  function openAdd() {
    setEditing(null);
    setName("");
    setUnit("kg");
    setPrice("");
    setDays("2");
    setIsExpress(false);
    setIsActive(true);
    setFormError("");
    setSheetOpen(true);
  }

  function openEdit(service: ServiceDto) {
    setEditing(service);
    setName(service.name);
    setUnit(service.unit);
    setPrice(String(service.pricePerUnit));
    setDays(String(service.estimatedDays));
    setIsExpress(service.isExpress);
    setIsActive(service.isActive);
    setFormError("");
    setSheetOpen(true);
  }

  async function saveService() {
    const cleanName = name.trim();
    const priceValue = parseNumber(price);
    const daysValue = Number(days.replace(/[^\d]/g, ""));
    if (cleanName.length < 2) {
      setFormError("Nama layanan wajib diisi.");
      return;
    }
    if (priceValue <= 0) {
      setFormError("Harga per satuan harus lebih dari 0.");
      return;
    }
    if (!Number.isFinite(daysValue) || daysValue < 0 || daysValue > 60) {
      setFormError("Estimasi hari harus antara 0 dan 60.");
      return;
    }
    setFormError("");
    try {
      if (editing) {
        await update.mutateAsync({
          id: editing.id,
          input: {
            name: cleanName,
            unit,
            pricePerUnit: priceValue,
            estimatedDays: daysValue,
            isExpress,
            isActive,
          },
        });
        setNotice(`${cleanName} berhasil diperbarui.`);
      } else {
        await create.mutateAsync({
          name: cleanName,
          unit,
          pricePerUnit: priceValue,
          estimatedDays: daysValue,
          isExpress,
          isActive,
        });
        setNotice(`${cleanName} ditambahkan ke daftar layanan.`);
      }
      setSheetOpen(false);
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  async function toggleService(service: ServiceDto, nextActive: boolean) {
    setError("");
    try {
      await update.mutateAsync({
        id: service.id,
        input: { isActive: nextActive },
      });
      setNotice(
        nextActive
          ? `${service.name} diaktifkan.`
          : `${service.name} dinonaktifkan.`,
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <AppScreen
      active="more"
      refreshing={services.isRefetching}
      onRefresh={() => void services.refetch()}
    >
      <BackButton label="Lainnya" onPress={() => router.back()} />
      <PageHeader
        title="Layanan & Harga"
        subtitle="Perubahan harga hanya berlaku untuk order baru."
        right={
          <AppButton
            title="Tambah"
            size="sm"
            icon={Plus}
            onPress={openAdd}
            testID="add-service"
          />
        }
      />

      <View className="flex-row items-center gap-2">
        <Chip
          label={`${activeCount} layanan aktif`}
          className="bg-primary-soft"
          textClassName="text-primary-strong"
        />
        <Chip
          label={`${list.length} total`}
          className="border border-border bg-card"
          textClassName="text-muted-foreground"
        />
      </View>

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      {services.isPending ? (
        <Text className="py-6 text-center text-xs text-muted-foreground">
          Memuat layanan…
        </Text>
      ) : services.error ? (
        <Notice tone="error">{errorMessage(services.error)}</Notice>
      ) : (
        <View className="gap-2.5">
          {list.map((service) => (
            <View
              key={service.id}
              className={`gap-2.5 rounded-2xl border border-border bg-card p-3.5 ${
                service.isActive ? "" : "opacity-75"
              }`}
            >
              <View className="flex-row items-center gap-3">
                <View className="size-10 items-center justify-center rounded-xl bg-primary-soft">
                  <Icon as={Tags} size={18} className="text-primary-strong" />
                </View>
                <View className="flex-1 gap-0.5">
                  <View className="flex-row items-center gap-1.5">
                    <Text
                      className="shrink text-sm font-bold text-foreground"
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
                  <Text className="text-xs font-bold text-primary-strong">
                    {rupiah(service.pricePerUnit)} / {UNIT_LABELS[service.unit]}
                  </Text>
                  <Text className="text-[11px] text-muted-foreground">
                    Estimasi {service.estimatedDays} hari
                  </Text>
                </View>
                <ToggleSwitch
                  checked={service.isActive}
                  label={`${service.isActive ? "Nonaktifkan" : "Aktifkan"} ${service.name}`}
                  onToggle={() =>
                    void toggleService(service, !service.isActive)
                  }
                />
              </View>
              <View className="flex-row items-center justify-between gap-2 border-t border-border pt-2">
                <Chip
                  label={service.isActive ? "Aktif" : "Nonaktif"}
                  className={
                    service.isActive ? "bg-success-soft" : "bg-muted"
                  }
                  textClassName={
                    service.isActive
                      ? "text-success"
                      : "text-muted-foreground"
                  }
                />
                <Pressable
                  onPress={() => openEdit(service)}
                  accessibilityRole="button"
                  className="flex-row items-center gap-1 rounded-lg px-2 py-1 active:bg-muted"
                >
                  <Icon as={Pencil} size={12} className="text-primary-strong" />
                  <Text className="text-[11px] font-bold text-primary-strong">
                    Edit
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}

      <Sheet
        visible={sheetOpen}
        title={editing ? "Edit layanan" : "Tambah layanan"}
        subtitle="Harga satuan dipakai saat order baru dicatat."
        onClose={() => setSheetOpen(false)}
      >
        <Field
          label="Nama layanan"
          labelId="service-name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setFormError("");
          }}
          placeholder="Contoh: Cuci Kering Lipat"
          editable={!pending}
        />
        <View className="gap-1.5">
          <Text className="text-xs font-semibold text-muted-foreground">
            Satuan
          </Text>
          <Segmented options={UNIT_OPTIONS} value={unit} onChange={setUnit} />
        </View>
        <View className="flex-row gap-2">
          <Field
            className="flex-1"
            label="Harga per satuan"
            labelId="service-price"
            value={price}
            onChangeText={(value) => {
              setPrice(value.replace(/[^\d]/g, ""));
              setFormError("");
            }}
            keyboardType="numeric"
            placeholder="7000"
            editable={!pending}
          />
          <Field
            className="w-28"
            label="Estimasi (hari)"
            labelId="service-days"
            value={days}
            onChangeText={(value) => {
              setDays(value.replace(/[^\d]/g, ""));
              setFormError("");
            }}
            keyboardType="numeric"
            placeholder="2"
            editable={!pending}
          />
        </View>
        <View className="flex-row items-center justify-between rounded-xl border border-border bg-muted px-3 py-2.5">
          <View className="flex-1 pr-2">
            <Text className="text-xs font-bold text-foreground">Layanan ekspres</Text>
            <Text className="text-[10.5px] text-muted-foreground">
              Ditandai sebagai pengerjaan cepat.
            </Text>
          </View>
          <ToggleSwitch
            checked={isExpress}
            label="Layanan ekspres"
            onToggle={() => setIsExpress((value) => !value)}
          />
        </View>
        <View className="flex-row items-center justify-between rounded-xl border border-border bg-muted px-3 py-2.5">
          <View className="flex-1 pr-2">
            <Text className="text-xs font-bold text-foreground">Layanan aktif</Text>
            <Text className="text-[10.5px] text-muted-foreground">
              Layanan nonaktif tidak muncul saat mencatat order.
            </Text>
          </View>
          <ToggleSwitch
            checked={isActive}
            label="Layanan aktif"
            onToggle={() => setIsActive((value) => !value)}
          />
        </View>
        {formError ? <Notice tone="error">{formError}</Notice> : null}
        <AppButton
          title={editing ? "Simpan perubahan" : "Tambah layanan"}
          onPress={saveService}
          loading={pending}
          testID="save-service"
        />
      </Sheet>
    </AppScreen>
  );
}
