import "@/global.css";

import { useEffect, useState } from "react";
import { PortalHost } from "@rn-primitives/portal";
import { QueryClientProvider } from "@tanstack/react-query";
import { SplashScreen, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { authClient } from "@/lib/auth-client";
import { isOwnerRole } from "@/components/app-shell";
import { createQueryClient } from "@/lib/query-client";
import { NAV_THEME } from "@/lib/theme";

// Keep the splash screen up until the stored session has been read.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { colorScheme } = useColorScheme();
  const [queryClient] = useState(createQueryClient);
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user.id;

  useEffect(() => {
    if (!isPending) SplashScreen.hide();
  }, [isPending]);

  // Cached data belongs to one account. Drop it whenever the account changes,
  // including sign-out, so the next person never sees it.
  useEffect(() => {
    queryClient.clear();
  }, [userId, queryClient]);

  const signedIn = Boolean(session);
  const isOwner = isOwnerRole(session?.user.role);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        value={NAV_THEME[colorScheme === "dark" ? "dark" : "light"]}
      >
        <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={signedIn} redirectTo="/sign-in">
            <Stack.Screen name="index" />
            <Stack.Screen name="order" />
            <Stack.Screen name="queue" />
            <Stack.Screen name="customers" />
            <Stack.Screen name="order/[id]" />
            <Stack.Screen name="more" />
            <Stack.Protected guard={isOwner} redirectTo="/order">
              <Stack.Screen name="home" />
              <Stack.Screen name="services" />
              <Stack.Screen name="reports" />
              <Stack.Screen name="settings" />
              <Stack.Screen name="users" />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected guard={!signedIn} redirectTo="/">
            <Stack.Screen name="sign-in" />
          </Stack.Protected>
        </Stack>
        <PortalHost />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
