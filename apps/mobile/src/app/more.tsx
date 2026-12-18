import { Alert, View } from "react-native";
import { useRouter } from "expo-router";
import {
  ChartColumn,
  LogOut,
  Printer,
  Store,
  Tags,
  Users,
} from "lucide-react-native";
import { AppScreen, PageHeader, isOwnerRole } from "@/components/app-shell";
import { Icon } from "@/components/ui/icon";
import {
  AppButton,
  Chip,
  Panel,
  SectionTitle,
  SelectRow,
} from "@/components/ui-kit";
import { Text } from "@/components/ui/text";
import { useSettings } from "@/features/laundry/hooks";
import { authClient } from "@/lib/auth-client";
import { initials } from "@/lib/format";

export default function MoreScreen() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const owner = isOwnerRole(session?.user.role);
  const settings = useSettings();
  const user = session?.user;
  if (!user) return null;

  function signOut() {
    Alert.alert("Keluar", "Yakin ingin keluar dari akun ini?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        onPress: () => {
          void authClient.signOut();
        },
      },
    ]);
  }

  return (
    <AppScreen active="more">
      <PageHeader
        eyebrow="Menu"
        title="Lainnya"
        subtitle="Kelola layanan, laporan, dan pengaturan outlet."
        right={
          <Chip
            label={settings.data?.outletName ?? "Outlet"}
            className="border border-border bg-card"
            textClassName="text-muted-foreground"
          />
        }
      />

      {owner ? (
        <>
          <View className="gap-1.5">
            <Text className="pl-1 text-[10.5px] font-bold uppercase tracking-[1px] text-muted-foreground">
              Kelola outlet
            </Text>
            <View className="overflow-hidden rounded-2xl border border-border bg-card">
              <SelectRow
                icon={Tags}
                title="Layanan & Harga"
                subtitle="Atur layanan, harga, dan estimasi."
                onPress={() => router.push("/services")}
              />
              <SelectRow
                icon={ChartColumn}
                iconClassName="bg-warning-soft text-warning"
                title="Laporan"
                subtitle="Rekap pendapatan dan layanan terpopuler."
                onPress={() => router.push("/reports")}
              />
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="pl-1 text-[10.5px] font-bold uppercase tracking-[1px] text-muted-foreground">
              Pengaturan
            </Text>
            <View className="overflow-hidden rounded-2xl border border-border bg-card">
              <SelectRow
                icon={Store}
                title="Pengaturan Outlet"
                subtitle="Nama, alamat, kontak, dan format nota."
                onPress={() => router.push("/settings")}
              />
              <SelectRow
                icon={Users}
                title="Kelola Pengguna"
                subtitle="Akun karyawan dan hak akses."
                onPress={() => router.push("/users")}
              />
            </View>
          </View>
        </>
      ) : (
        <Panel>
          <SectionTitle title="Akses karyawan" />
          <Text className="text-xs leading-5 text-muted-foreground">
            Kamu bisa mencatat order, mengubah status cucian, mengelola
            pelanggan, dan menerima pembayaran. Menu harga, laporan, dan
            pengaturan hanya untuk pemilik outlet.
          </Text>
        </Panel>
      )}

      <View className="flex-row items-start gap-3 rounded-2xl border border-dashed border-input bg-card p-3">
        <View className="size-8 items-center justify-center rounded-xl bg-muted">
          <Icon as={Printer} size={16} className="text-muted-foreground" />
        </View>
        <View className="flex-1 gap-1">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-sm font-bold text-foreground">
              Printer Bluetooth
            </Text>
            <Chip
              label="Rencana"
              className="bg-muted"
              textClassName="text-muted-foreground"
            />
          </View>
          <Text className="text-[11px] leading-4 text-muted-foreground">
            Cetak nota thermal langsung dari aplikasi — untuk versi berikutnya.
          </Text>
        </View>
      </View>

      <Panel>
        <View className="flex-row items-center gap-3">
          <View className="size-10 items-center justify-center rounded-full bg-primary-soft">
            <Text className="text-xs font-extrabold text-primary-strong">
              {initials(user.name)}
            </Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text
              className="text-sm font-bold text-foreground"
              numberOfLines={1}
            >
              {user.name}
            </Text>
            <Text
              className="text-[11px] text-muted-foreground"
              numberOfLines={1}
            >
              {user.email} • {owner ? "Pemilik" : "Karyawan"}
            </Text>
          </View>
          <Chip
            label={owner ? "Pemilik" : "Karyawan"}
            className={owner ? "bg-primary-soft" : "bg-muted"}
            textClassName={
              owner ? "text-primary-strong" : "text-muted-foreground"
            }
          />
        </View>
        <AppButton
          title="Keluar"
          variant="outline"
          icon={LogOut}
          onPress={signOut}
          testID="sign-out"
        />
      </Panel>
    </AppScreen>
  );
}
