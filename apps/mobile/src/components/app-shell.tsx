import type { ReactNode } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import {
  ChartColumn,
  ChevronLeft,
  ClipboardList,
  House,
  Menu,
  Shirt,
  Users,
} from "lucide-react-native";
import { roleHasPermission } from "@starter/shared/permissions";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { authClient } from "@/lib/auth-client";

export type MainTab = "home" | "order" | "queue" | "customers" | "more";

const STAFF_TABS = [
  { key: "order", label: "Order", href: "/order", icon: ClipboardList },
  { key: "queue", label: "Antrian", href: "/queue", icon: Shirt },
  { key: "customers", label: "Pelanggan", href: "/customers", icon: Users },
  { key: "more", label: "Lainnya", href: "/more", icon: Menu },
] as const;

const OWNER_TABS = [
  { key: "home", label: "Beranda", href: "/home", icon: House },
  ...STAFF_TABS,
] as const;

export function isOwnerRole(role: string | null | undefined) {
  return roleHasPermission(role, { laundry: ["read-reports"] });
}

export function BottomNav({ active }: { active: MainTab }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const owner = isOwnerRole(session?.user.role);
  const tabs = owner ? OWNER_TABS : STAFF_TABS;

  return (
    <View
      className="border-t border-border bg-card"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      <View className="flex-row px-1.5 pt-1.5">
        {tabs.map((tab) => {
          const selected = active === tab.key || pathname === tab.href;
          return (
            <Pressable
              key={tab.key}
              testID={`tab-${tab.key}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => router.replace(tab.href as never)}
              className="flex-1 items-center gap-0.5 rounded-xl py-1.5 active:bg-muted"
            >
              <Icon
                as={tab.icon}
                size={21}
                className={selected ? "text-primary" : "text-muted-foreground"}
              />
              <Text
                className={`text-[10.5px] font-semibold ${
                  selected ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function AppScreen({
  active,
  children,
  refreshing = false,
  onRefresh,
  contentGap = "gap-3",
}: {
  active: MainTab;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentGap?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerClassName={`${contentGap} p-4 pb-8`}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      <BottomNav active={active} />
    </View>
  );
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  right,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  right?: ReactNode;
}) {
  return (
    <View className="gap-1">
      {eyebrow ? (
        <Text className="text-[11px] font-bold uppercase tracking-[1px] text-primary-strong">
          {eyebrow}
        </Text>
      ) : null}
      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-[24px] font-extrabold leading-tight tracking-tight text-foreground">
          {title}
        </Text>
        {right}
      </View>
      {subtitle ? (
        <Text className="text-[13px] leading-5 text-muted-foreground">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function BackButton({
  label = "Kembali",
  onPress,
}: {
  label?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="-ml-2 flex-row items-center gap-1 self-start rounded-lg px-2 py-1.5 active:bg-muted"
    >
      <Icon as={ChevronLeft} size={16} className="text-primary-strong" />
      <Text className="text-xs font-bold text-primary-strong">{label}</Text>
    </Pressable>
  );
}

export function DetailHeader({ title }: { title: string }) {
  const router = useRouter();
  return (
    <View className="flex-row items-center gap-2 border-b border-border bg-card px-4 py-3">
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Kembali"
        className="size-9 items-center justify-center rounded-full active:bg-muted"
      >
        <Icon as={ChevronLeft} size={20} className="text-foreground" />
      </Pressable>
      <Text
        className="flex-1 text-base font-extrabold tracking-tight"
        numberOfLines={1}
      >
        {title}
      </Text>
    </View>
  );
}

// Kept here so screens can share the bar-chart icon in menus.
export { ChartColumn };
