import { Redirect } from "expo-router";
import { isOwnerRole } from "@/components/app-shell";
import { authClient } from "@/lib/auth-client";

// Owners start on the daily summary; staff start on Catat Order.
export default function Index() {
  const { data: session } = authClient.useSession();
  return (
    <Redirect href={isOwnerRole(session?.user.role) ? "/home" : "/order"} />
  );
}
