import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { WashingMachine } from "lucide-react-native";
import { AppButton, Field, Notice, Panel } from "@/components/ui-kit";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { authClient } from "@/lib/auth-client";

// Sign-in only: this is an internal outlet app, so accounts are created by the
// owner (or seeded) instead of a public sign-up screen.
export function AuthForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });
      if (result.error) {
        const message = result.error.message ?? "";
        if (/banned/i.test(message)) {
          setError("Akun ini sudah dinonaktifkan. Hubungi pemilik outlet.");
        } else {
          setError("Email atau kata sandi salah. Coba lagi.");
        }
      }
    } catch {
      setError("Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.");
    } finally {
      setPending(false);
    }
  }

  const incomplete = !email.trim() || password.length < 1;

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerClassName="flex-grow justify-center gap-6 p-5"
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-3">
          <View className="size-14 items-center justify-center rounded-2xl bg-primary">
            <Icon as={WashingMachine} size={28} className="text-primary-foreground" />
          </View>
          <View className="gap-1">
            <Text className="text-[11px] font-bold uppercase tracking-[1.5px] text-primary-strong">
              Kelola Laundry
            </Text>
            <Text className="text-[28px] font-extrabold leading-tight tracking-tight text-foreground">
              Masuk ke aplikasi
            </Text>
            <Text className="text-sm leading-6 text-muted-foreground">
              Catat order, pantau antrian cucian, dan kelola pembayaran outlet
              langsung dari HP.
            </Text>
          </View>
        </View>

        <Panel className="gap-4 p-4">
          <Field
            label="Email"
            labelId="login-email"
            testID="email"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setError("");
            }}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder="nama@outlet.id"
            maxLength={254}
            editable={!pending}
          />
          <Field
            label="Kata sandi"
            labelId="login-password"
            testID="password"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setError("");
            }}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            placeholder="Masukkan kata sandi"
            maxLength={128}
            editable={!pending}
            onSubmitEditing={incomplete ? undefined : submit}
            returnKeyType="done"
          />
          {error ? <Notice tone="error">{error}</Notice> : null}
          <AppButton
            title={pending ? "Memproses…" : "Masuk"}
            onPress={submit}
            size="lg"
            loading={pending}
            disabled={incomplete}
            testID="login-submit"
          />
        </Panel>

        <Text className="text-center text-xs leading-5 text-muted-foreground">
          Akun karyawan dibuat oleh pemilik outlet. Tidak ada pendaftaran publik.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
