import type { ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, ChevronDown, X } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <View
      className={`gap-3 rounded-2xl border border-border bg-card p-4 ${className}`}
    >
      {children}
    </View>
  );
}

export function SectionTitle({
  title,
  right,
}: {
  title: string;
  right?: ReactNode;
}) {
  return (
    <View className="flex-row items-center justify-between gap-2">
      <Text className="text-base font-bold tracking-tight text-foreground">
        {title}
      </Text>
      {right}
    </View>
  );
}

export function Chip({
  label,
  className = "",
  textClassName = "",
}: {
  label: string;
  className?: string;
  textClassName?: string;
}) {
  return (
    <View className={`self-start rounded-full px-2.5 py-1 ${className}`}>
      <Text className={`text-[10.5px] font-bold leading-none ${textClassName}`}>
        {label}
      </Text>
    </View>
  );
}

type ButtonVariant =
  "primary" | "outline" | "soft" | "success" | "danger" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

const BUTTON_BASE: Record<ButtonVariant, string> = {
  primary: "border-primary bg-primary",
  outline: "border-border bg-card",
  soft: "border-transparent bg-primary-soft",
  success: "border-success bg-success",
  danger: "border-destructive bg-destructive",
  ghost: "border-transparent bg-transparent",
};

const BUTTON_TEXT: Record<ButtonVariant, string> = {
  primary: "text-primary-foreground",
  outline: "text-foreground",
  soft: "text-primary-strong",
  success: "text-success-foreground",
  danger: "text-destructive-foreground",
  ghost: "text-primary-strong",
};

const BUTTON_ICON: Record<ButtonVariant, string> = {
  primary: "text-primary-foreground",
  outline: "text-foreground",
  soft: "text-primary-strong",
  success: "text-success-foreground",
  danger: "text-destructive-foreground",
  ghost: "text-primary-strong",
};

const BUTTON_SIZE: Record<ButtonSize, string> = {
  sm: "h-9 rounded-full px-3.5",
  md: "h-11 rounded-xl px-4",
  lg: "h-12 rounded-xl px-5",
};

const BUTTON_TEXT_SIZE: Record<ButtonSize, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-[15px]",
};

export function AppButton({
  title,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  icon,
  className = "",
  testID,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  icon?: LucideIcon;
  className?: string;
  testID?: string;
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      testID={testID}
      onPress={isDisabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      className={`flex-row items-center justify-center gap-2 border active:opacity-80 ${BUTTON_BASE[variant]} ${BUTTON_SIZE[size]} ${
        isDisabled ? "opacity-50" : ""
      } ${className}`}
    >
      {loading ? (
        <ActivityIndicator size="small" className={BUTTON_ICON[variant]} />
      ) : icon ? (
        <Icon
          as={icon}
          size={size === "sm" ? 15 : 17}
          className={BUTTON_ICON[variant]}
        />
      ) : null}
      <Text
        className={`font-bold ${BUTTON_TEXT[variant]} ${BUTTON_TEXT_SIZE[size]}`}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  labelId,
  hint,
  error,
  multiline = false,
  numberOfLines = 3,
  className = "",
  ...props
}: TextInputProps & {
  label: string;
  labelId: string;
  hint?: string;
  error?: string;
  multiline?: boolean;
}) {
  const Component = multiline ? Textarea : Input;
  return (
    <View className={`gap-1.5 ${className}`}>
      <Text
        nativeID={labelId}
        className="text-xs font-semibold text-muted-foreground"
      >
        {label}
      </Text>
      <Component
        aria-labelledby={labelId}
        placeholderTextColor="#557077"
        numberOfLines={multiline ? numberOfLines : undefined}
        {...(props as TextInputProps)}
      />
      {error ? (
        <Text className="text-[11px] font-medium leading-4 text-destructive">
          {error}
        </Text>
      ) : hint ? (
        <Text className="text-[11px] leading-4 text-muted-foreground">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function Notice({
  tone = "success",
  children,
}: {
  tone?: "success" | "error" | "info";
  children: ReactNode;
}) {
  const styles =
    tone === "success"
      ? "bg-success-soft text-success"
      : tone === "error"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground";
  return (
    <View className={`rounded-xl p-3 ${styles}`}>
      <Text className={`text-xs font-semibold leading-5 ${styles}`}>
        {children}
      </Text>
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ key: T; label: string }>;
  value: T;
  onChange: (key: T) => void;
}) {
  return (
    <View className="flex-row gap-1 rounded-xl border border-border bg-muted p-1">
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            className={`flex-1 items-center justify-center rounded-lg px-1 py-2 ${
              selected ? "bg-card shadow-sm" : ""
            }`}
          >
            <Text
              className={`text-[11.5px] font-semibold ${
                selected ? "text-primary-strong" : "text-muted-foreground"
              }`}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ToggleSwitch({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <Pressable
      role="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={onToggle}
      className={`h-6 w-11 justify-center rounded-full border px-0.5 ${
        checked ? "border-primary bg-primary" : "border-input bg-muted"
      }`}
    >
      <View
        className={`size-4 rounded-full bg-white shadow-sm ${checked ? "self-end" : "self-start"}`}
      />
    </Pressable>
  );
}

export function Sheet({
  visible,
  title,
  subtitle,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="absolute inset-0 bg-black/45">
          <Pressable
            className="flex-1"
            onPress={onClose}
            accessibilityLabel="Tutup"
          />
        </View>
        <View
          className="overflow-hidden rounded-t-3xl border-t border-border bg-card"
          style={{ maxHeight: height * 0.9 }}
        >
          <View className="shrink" style={{ paddingBottom: insets.bottom }}>
            <View className="flex-row items-start justify-between gap-3 border-b border-border px-4 py-3">
              <View className="flex-1 gap-0.5">
                <Text className="text-lg font-extrabold tracking-tight text-foreground">
                  {title}
                </Text>
                {subtitle ? (
                  <Text className="text-xs leading-4 text-muted-foreground">
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Tutup"
                className="size-8 items-center justify-center rounded-lg border border-border active:bg-muted"
              >
                <Icon as={X} size={15} className="text-muted-foreground" />
              </Pressable>
            </View>
            <ScrollView
              style={{ flexShrink: 1 }}
              contentContainerClassName="gap-3 p-4"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SelectRow({
  icon,
  iconClassName = "bg-primary-soft text-primary-strong",
  title,
  subtitle,
  onPress,
  right,
}: {
  icon: LucideIcon;
  iconClassName?: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  right?: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-row items-center gap-3 border-b border-border bg-card p-3 active:bg-muted"
    >
      <View
        className={`size-9 items-center justify-center rounded-xl ${iconClassName}`}
      >
        <Icon
          as={icon}
          size={18}
          className={
            iconClassName.split(" ").find((part) => part.startsWith("text-")) ??
            "text-primary-strong"
          }
        />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-sm font-bold leading-5 text-foreground">
          {title}
        </Text>
        {subtitle ? (
          <Text
            className="text-[11px] leading-4 text-muted-foreground"
            numberOfLines={2}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ?? (
        <Icon
          as={ChevronDown}
          size={15}
          className="rotate-[-90deg] text-muted-foreground"
        />
      )}
    </Pressable>
  );
}

export function CheckMark({ label }: { label?: string }) {
  return (
    <View className="flex-row items-center gap-1">
      <Icon as={Check} size={13} className="text-success" />
      {label ? (
        <Text className="text-[11px] font-semibold text-success">{label}</Text>
      ) : null}
    </View>
  );
}
