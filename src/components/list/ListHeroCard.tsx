import GroupSwitcherModal from "@/components/groups/GroupSwitcherModal";
import { useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Text, TouchableOpacity, useColorScheme, View } from "react-native";

/** Displays active group switcher, ETB budget summary, and overall grocery progress. */
export default function ListHeroCard() {
  const items = useGroceryStore((state) => state.items);
  const groups = useGroceryStore((state) => state.groups);
  const activeGroupId = useGroceryStore((state) => state.activeGroupId);
  const isDark = useColorScheme() === "dark";
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const activeGroup =
    groups.find((group) => group.id === activeGroupId) ?? groups[0] ?? null;

  const { completedCount, pendingCount, completionRate, estimatedEtb, spentEtb } =
    useMemo(() => {
      let completed = 0;
      let est = 0;
      let spent = 0;

      for (const item of items) {
        const lineTotal = item.quantity * (item.price_etb ?? 0);
        est += lineTotal;
        if (item.purchased) {
          completed += 1;
          spent += lineTotal;
        }
      }

      const pending = items.length - completed;
      const rate = items.length
        ? Math.min(100, Math.max(0, Math.round((completed / items.length) * 100)))
        : 0;

      return {
        completedCount: completed,
        pendingCount: pending,
        completionRate: rate,
        estimatedEtb: est,
        spentEtb: spent,
      };
    }, [items]);

  const switcherIconColor = isDark ? "#34D399" : "#15803D";
  const switcherChevronColor = isDark ? "#9DB8AA" : "#486856";

  return (
    <>
      <View className="rounded-3xl bg-primary p-5">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-xs font-bold uppercase tracking-[1.2px] text-primary-foreground/80">
            Active List
          </Text>

          {groups.length > 0 ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Switch grocery group"
              activeOpacity={0.85}
              onPress={() => setSwitcherOpen(true)}
              className="flex-row items-center gap-2 rounded-full border border-border/60 bg-card px-3.5 py-1.5"
            >
              <FontAwesome6
                name="layer-group"
                size={12}
                color={switcherIconColor}
              />
              <Text
                numberOfLines={1}
                className="max-w-[140px] text-xs font-extrabold text-foreground"
              >
                {activeGroup?.name ?? "My List"}
              </Text>
              <FontAwesome6
                name="chevron-down"
                size={10}
                color={switcherChevronColor}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        <Text className="mt-2 text-3xl font-extrabold text-primary-foreground">
          {activeGroup ? activeGroup.name : "Your Grocery Board"}
        </Text>

        <Text className="mt-1 text-sm font-medium text-primary-foreground/85">
          {pendingCount} pending · {completedCount} completed
          {activeGroup && activeGroup.member_count > 1
            ? ` · ${activeGroup.member_count} members`
            : ""}
        </Text>

        {estimatedEtb > 0 ? (
          <View className="mt-3 flex-row items-center justify-between rounded-2xl bg-black/10 px-3.5 py-2">
            <Text className="text-xs font-semibold text-primary-foreground/85">
              Est. {estimatedEtb.toLocaleString()} ETB
            </Text>
            <Text className="text-xs font-extrabold text-primary-foreground">
              Spent {spentEtb.toLocaleString()} ETB
            </Text>
          </View>
        ) : null}

        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: completionRate }}
          className="mt-4 overflow-hidden rounded-full bg-white/40"
        >
          <View
            className="h-2 rounded-full bg-secondary"
            style={{ width: `${completionRate}%` }}
          />
        </View>
      </View>

      <GroupSwitcherModal
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
    </>
  );
}
