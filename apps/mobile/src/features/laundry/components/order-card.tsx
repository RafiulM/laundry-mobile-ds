import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { CalendarDays } from "lucide-react-native";
import type { OrderDto } from "@starter/shared/types";
import { Chip } from "@/components/ui-kit";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  formatShortDateId,
  formatTimeId,
  itemsSummary,
  paymentChipClass,
  rupiah,
  statusChipClass,
} from "@/lib/format";

export function OrderCard({
  order,
  onPress,
  footer,
}: {
  order: OrderDto;
  onPress?: () => void;
  footer?: ReactNode;
}) {
  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-card">
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Order ${order.orderCode} untuk ${order.customer.name}`}
        className="gap-2 p-3.5 active:bg-muted"
      >
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-[11px] font-bold tracking-wide text-muted-foreground">
            {order.orderCode}
          </Text>
          <Chip
            label={ORDER_STATUS_LABELS[order.status]}
            className={statusChipClass(order.status)}
            textClassName={statusChipClass(order.status).split(" ")[1]}
          />
        </View>
        <View className="flex-row items-center justify-between gap-2">
          <Text
            className="flex-1 text-sm font-bold text-foreground"
            numberOfLines={1}
          >
            {order.customer.name}
          </Text>
          <Text className="text-sm font-extrabold text-foreground">
            {rupiah(order.totalAmount)}
          </Text>
        </View>
        <Text
          className="text-[11.5px] leading-4 text-muted-foreground"
          numberOfLines={1}
        >
          {itemsSummary(order.items)}
        </Text>
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1">
            <Icon
              as={CalendarDays}
              size={12}
              className="text-muted-foreground"
            />
            <Text className="text-[11px] text-muted-foreground">
              Est. {formatShortDateId(order.estimatedDoneAt)} •{" "}
              {formatTimeId(order.receivedAt)}
            </Text>
          </View>
          <Chip
            label={PAYMENT_STATUS_LABELS[order.paymentStatus]}
            className={paymentChipClass(order.paymentStatus)}
            textClassName={paymentChipClass(order.paymentStatus).split(" ")[1]}
          />
        </View>
      </Pressable>
      {footer ? (
        <View className="border-t border-border px-3.5 py-2.5">{footer}</View>
      ) : null}
    </View>
  );
}
