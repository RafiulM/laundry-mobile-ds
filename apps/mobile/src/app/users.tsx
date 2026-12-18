import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import type { UserDto } from "@starter/shared/types";
import { Info, Pencil, Plus } from "lucide-react-native";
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
  useCreateUser,
  useUpdateUser,
  useUsers,
} from "@/features/laundry/hooks";
import { errorMessage } from "@/lib/api/client";
import { authClient } from "@/lib/auth-client";
import { initials } from "@/lib/format";

export default function UsersScreen() {
  const router = useRouter();
  const users = useUsers();
  const create = useCreateUser();
  const update = useUpdateUser();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [roleTarget, setRoleTarget] = useState<UserDto | null>(null);
  const [roleValue, setRoleValue] = useState<"owner" | "staff">("staff");
  const [roleError, setRoleError] = useState("");
  const { data: session } = authClient.useSession();
  const currentUserId = session?.user.id;

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const list = users.data ?? [];
  const activeCount = list.filter((item) => item.isActive).length;

  function openAdd() {
    setName("");
    setEmail("");
    setPhone("");
    setPassword("");
    setFormError("");
    setSheetOpen(true);
  }

  async function submitUser() {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    if (cleanName.length < 2) {
      setFormError("Nama karyawan wajib diisi.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError("Masukkan email yang valid.");
      return;
    }
    if (cleanPhone && cleanPhone.replace(/\D/g, "").length < 8) {
      setFormError("Nomor HP minimal 8 digit.");
      return;
    }
    if (password.length < 8) {
      setFormError("Kata sandi minimal 8 karakter.");
      return;
    }
    setFormError("");
    try {
      const created = await create.mutateAsync({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password,
        role: "staff",
      });
      setSheetOpen(false);
      setNotice(`Akun ${created.name} ditambahkan sebagai Karyawan.`);
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  async function toggleActive(
    id: string,
    nextActive: boolean,
    displayName: string,
  ) {
    setError("");
    try {
      await update.mutateAsync({ id, input: { isActive: nextActive } });
      setNotice(
        nextActive
          ? `Akses ${displayName} diaktifkan.`
          : `Akses ${displayName} dinonaktifkan.`,
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function openRole(user: UserDto) {
    setRoleTarget(user);
    setRoleValue(user.role);
    setRoleError("");
  }

  async function saveRole() {
    if (!roleTarget) return;
    if (roleValue === roleTarget.role) {
      setRoleTarget(null);
      return;
    }
    setRoleError("");
    try {
      await update.mutateAsync({
        id: roleTarget.id,
        input: { role: roleValue },
      });
      setNotice(
        `${roleTarget.name} sekarang ${roleValue === "owner" ? "Pemilik" : "Karyawan"}.`,
      );
      setRoleTarget(null);
    } catch (err) {
      setRoleError(errorMessage(err));
    }
  }

  return (
    <AppScreen
      active="more"
      refreshing={users.isRefetching}
      onRefresh={() => void users.refetch()}
    >
      <BackButton label="Lainnya" onPress={() => router.back()} />
      <PageHeader
        title="Kelola Pengguna"
        subtitle="Atur akun karyawan dan hak akses ke aplikasi."
        right={
          <AppButton
            title="Tambah"
            size="sm"
            icon={Plus}
            onPress={openAdd}
            testID="add-user"
          />
        }
      />

      <View className="flex-row items-center gap-2">
        <Chip
          label={`${activeCount} akun aktif`}
          className="border border-border bg-card"
          textClassName="text-muted-foreground"
        />
      </View>

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      {users.isPending ? (
        <Text className="py-6 text-center text-xs text-muted-foreground">
          Memuat pengguna…
        </Text>
      ) : users.error ? (
        <Notice tone="error">{errorMessage(users.error)}</Notice>
      ) : (
        <View className="gap-2.5">
          {list.map((item) => {
            const isOwner = item.role === "owner";
            const active = item.isActive;
            return (
              <View
                key={item.id}
                className="gap-2 rounded-2xl border border-border bg-card p-3"
              >
                <View className="flex-row items-center gap-3">
                  <View
                    className={`size-9 items-center justify-center rounded-full ${
                      active ? "bg-primary-soft" : "bg-muted"
                    }`}
                  >
                    <Text
                      className={`text-xs font-extrabold ${
                        active ? "text-primary-strong" : "text-muted-foreground"
                      }`}
                    >
                      {initials(item.name)}
                    </Text>
                  </View>
                  <View className="flex-1 gap-0.5">
                    <View className="flex-row items-center gap-1.5">
                      <Text
                        className={`shrink text-sm font-bold ${
                          active ? "text-foreground" : "text-muted-foreground"
                        }`}
                        numberOfLines={1}
                      >
                        {item.name}
                      </Text>
                      <Chip
                        label={isOwner ? "Pemilik" : "Karyawan"}
                        className={isOwner ? "bg-primary-soft" : "bg-muted"}
                        textClassName={
                          isOwner
                            ? "text-primary-strong"
                            : "text-muted-foreground"
                        }
                      />
                    </View>
                    <Text
                      className="text-[11px] text-muted-foreground"
                      numberOfLines={1}
                    >
                      {item.phone
                        ? `${item.email} • ${item.phone}`
                        : item.email}
                    </Text>
                  </View>
                  {isOwner ? (
                    <Chip
                      label={active ? "Utama" : "Nonaktif"}
                      className="bg-muted"
                      textClassName="text-muted-foreground"
                    />
                  ) : (
                    <ToggleSwitch
                      checked={active}
                      label={`${active ? "Nonaktifkan" : "Aktifkan"} ${item.name}`}
                      onToggle={() =>
                        void toggleActive(item.id, !active, item.name)
                      }
                    />
                  )}
                </View>
                {item.id !== currentUserId ? (
                  <View className="flex-row items-center justify-between border-t border-border pt-2">
                    <Text className="text-[10.5px] text-muted-foreground">
                      {active ? "Akun aktif" : "Akses dinonaktifkan"}
                    </Text>
                    <Pressable
                      onPress={() => openRole(item)}
                      accessibilityRole="button"
                      className="flex-row items-center gap-1 rounded-lg px-2 py-1 active:bg-muted"
                    >
                      <Icon
                        as={Pencil}
                        size={11}
                        className="text-primary-strong"
                      />
                      <Text className="text-[10.5px] font-bold text-primary-strong">
                        Ubah peran
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      <View className="flex-row items-start gap-2 rounded-xl border border-border bg-muted p-3">
        <Icon as={Info} size={14} className="mt-0.5 text-muted-foreground" />
        <Text className="flex-1 text-[10.5px] leading-4 text-muted-foreground">
          Pemilik bisa melihat laporan dan mengatur layanan. Karyawan fokus
          mencatat order, status cucian, dan pembayaran. Akun yang dinonaktifkan
          langsung tidak bisa dipakai login.
        </Text>
      </View>

      <Sheet
        visible={sheetOpen}
        title="Tambah karyawan"
        subtitle="Akun baru langsung aktif sebagai Karyawan."
        onClose={() => setSheetOpen(false)}
      >
        <Field
          label="Nama lengkap"
          labelId="new-user-name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setFormError("");
          }}
          placeholder="Contoh: Rina Kusuma"
          editable={!create.isPending}
        />
        <Field
          label="Email"
          labelId="new-user-email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setFormError("");
          }}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="nama@kelolalaundry.id"
          editable={!create.isPending}
        />
        <Field
          label="Nomor HP (opsional)"
          labelId="new-user-phone"
          value={phone}
          onChangeText={(value) => {
            setPhone(value);
            setFormError("");
          }}
          keyboardType="phone-pad"
          placeholder="0812-3456-7890"
          editable={!create.isPending}
        />
        <Field
          label="Kata sandi awal"
          labelId="new-user-password"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setFormError("");
          }}
          secureTextEntry
          autoCapitalize="none"
          placeholder="Minimal 8 karakter"
          hint="Berikan email dan kata sandi ini ke karyawan untuk login pertama."
          editable={!create.isPending}
        />
        {formError ? <Notice tone="error">{formError}</Notice> : null}
        <AppButton
          title="Simpan akun"
          onPress={submitUser}
          loading={create.isPending}
          testID="save-user"
        />
      </Sheet>

      <Sheet
        visible={Boolean(roleTarget)}
        title={roleTarget ? `Ubah peran — ${roleTarget.name}` : "Ubah peran"}
        subtitle="Pemilik bisa mengatur layanan, laporan, dan pengguna."
        onClose={() => setRoleTarget(null)}
      >
        <Segmented
          options={[
            { key: "staff", label: "Karyawan" },
            { key: "owner", label: "Pemilik" },
          ]}
          value={roleValue}
          onChange={setRoleValue}
        />
        <Text className="text-[11px] leading-4 text-muted-foreground">
          Karyawan fokus mencatat order, status cucian, dan pembayaran. Pemilik
          mendapat menu layanan, laporan, pengaturan, dan pengguna.
        </Text>
        {roleError ? <Notice tone="error">{roleError}</Notice> : null}
        <AppButton
          title="Simpan peran"
          onPress={saveRole}
          loading={update.isPending}
        />
      </Sheet>
    </AppScreen>
  );
}
