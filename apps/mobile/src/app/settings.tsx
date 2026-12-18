import { useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { AppScreen, BackButton, PageHeader } from "@/components/app-shell";
import {
  AppButton,
  Chip,
  Field,
  Notice,
  Panel,
  SectionTitle,
} from "@/components/ui-kit";
import { Text } from "@/components/ui/text";
import { useSettings, useUpdateSettings } from "@/features/laundry/hooks";
import { errorMessage } from "@/lib/api/client";
import { rupiah } from "@/lib/format";

export default function SettingsScreen() {
  const router = useRouter();
  const settings = useSettings();
  const update = useUpdateSettings();
  const hydrated = useRef(false);

  const [outletName, setOutletName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [template, setTemplate] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (hydrated.current || !settings.data) return;
    hydrated.current = true;
    setOutletName(settings.data.outletName);
    setPhone(settings.data.phone);
    setAddress(settings.data.address);
    setTemplate(settings.data.receiptTemplate);
  }, [settings.data]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function save() {
    const name = outletName.trim();
    const cleanPhone = phone.trim();
    if (name.length < 2) {
      setError("Nama outlet wajib diisi.");
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 8) {
      setError("Masukkan nomor WhatsApp outlet yang valid.");
      return;
    }
    if (address.trim().length < 4) {
      setError("Alamat outlet wajib diisi.");
      return;
    }
    if (template.trim().length < 1) {
      setError("Format nota tidak boleh kosong.");
      return;
    }
    setError("");
    setNotice("");
    try {
      await update.mutateAsync({
        outletName: name,
        phone: cleanPhone,
        address: address.trim(),
        receiptTemplate: template.trim(),
      });
      setNotice("Pengaturan outlet berhasil disimpan.");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const preview = template
    ? template
        .replaceAll("{pelanggan}", "Dewi Lestari")
        .replaceAll("{outlet}", outletName.trim() || "Kelola Laundry")
        .replaceAll("{kode}", "KLD-1218-007")
        .replaceAll("{layanan}", "3 kg Cuci Kering Lipat")
        .replaceAll("{total}", rupiah(21000))
        .replaceAll("{estimasi}", "Sabtu, 20 Des 2026")
        .replaceAll("{status_bayar}", "Belum bayar")
        .replaceAll("{sisa}", rupiah(21000))
        .replaceAll("{alamat}", address.trim() || "-")
        .replaceAll("{telepon}", phone.trim() || "-")
        .replaceAll("{catatan}", "-")
    : "Preview tampil setelah format nota diisi.";

  return (
    <AppScreen active="more">
      <BackButton label="Lainnya" onPress={() => router.back()} />
      <PageHeader
        title="Pengaturan Outlet"
        subtitle="Identitas outlet ini dipakai di nota pelanggan."
        right={
          <Chip
            label="Satu outlet"
            className="border border-border bg-card"
            textClassName="text-muted-foreground"
          />
        }
      />

      {notice ? <Notice tone="success">{notice}</Notice> : null}

      <Panel>
        <Field
          label="Nama outlet"
          labelId="settings-name"
          value={outletName}
          onChangeText={(value) => {
            setOutletName(value);
            setError("");
          }}
          placeholder="Contoh: Kelola Laundry"
          editable={!update.isPending}
        />
        <Field
          label="Nomor WhatsApp outlet"
          labelId="settings-phone"
          value={phone}
          onChangeText={(value) => {
            setPhone(value);
            setError("");
          }}
          keyboardType="phone-pad"
          placeholder="0812-3456-7890"
          editable={!update.isPending}
        />
        <Field
          label="Alamat outlet"
          labelId="settings-address"
          value={address}
          onChangeText={(value) => {
            setAddress(value);
            setError("");
          }}
          multiline
          numberOfLines={2}
          placeholder="Contoh: Jl. Merpati No. 21, Depok"
          editable={!update.isPending}
        />
        <Field
          label="Format nota WhatsApp"
          labelId="settings-template"
          value={template}
          onChangeText={(value) => setTemplate(value)}
          multiline
          numberOfLines={8}
          hint="Placeholder: {pelanggan}, {kode}, {layanan}, {total}, {estimasi}, {status_bayar}, {sisa}, {outlet}, {alamat}, {telepon}"
          editable={!update.isPending}
        />
        {error ? <Notice tone="error">{error}</Notice> : null}
        <AppButton
          title="Simpan pengaturan"
          onPress={save}
          loading={update.isPending}
          testID="save-settings"
        />
      </Panel>

      <Panel>
        <SectionTitle
          title="Preview nota WhatsApp"
          right={
            <Chip
              label="WhatsApp"
              className="bg-success-soft"
              textClassName="text-success"
            />
          }
        />
        <View className="rounded-xl bg-success-soft p-3">
          <Text className="text-xs leading-5 text-foreground">{preview}</Text>
        </View>
      </Panel>
    </AppScreen>
  );
}
