import GroupSwitcherModal from "@/components/groups/GroupSwitcherModal";
import { useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { useState } from "react";
import { Text, TouchableOpacity, useColorScheme, View } from "react-native";

/** Displays active group switcher and overall grocery progress with pending/completed counts. */
export default function ListHeroCard() {
  const items = useGroceryStore((state) => state.items);
  const groups = useGroceryStore((state) => state.groups);
  const activeGroupId = useGroceryStore((state) => state.activeGroupId);
  const isDark = useColorScheme() === "dark";
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const activeGroup =
    groups.find((group) => group.id === activeGroupId) ?? groups[0] ?? null;

  const completedCount = items.filter((item) => item.purchased).length;
  const pendingCount = items.length - completedCount;
  const completionRate = items.length
    ? Math.min(100, Math.max(0, Math.round((completedCount / items.length) * 100)))
    : 0;

  const badgeIconColor = isDark ? "#0A2416" : "#FFFFFF";

  return (
    <>
      <View className="rounded-3xl bg-primary p-5">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-sm font-semibold uppercase tracking-[1px] text-primary-foreground/70">
            Today
          </Text>

          {groups.length > 0 ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setSwitcherOpen(true)}
              className="flex-row items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 dark:bg-black/15"
            >
              <FontAwesome6
                name="layer-group"
                size={11}
                color={badgeIconColor}
              />
              <Text className="text-xs font-bold text-primary-foreground">
                {activeGroup?.name ?? "My List"}
              </Text>
              <FontAwesome6
                name="chevron-down"
                size={10}
                color={badgeIconColor}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        <Text className="mt-1 text-3xl font-extrabold text-primary-foreground">
          {activeGroup ? activeGroup.name : "Your Grocery Board"}
        </Text>

        <Text className="mt-1 text-sm text-primary-foreground/80">
          {pendingCount} pending · {completedCount} completed
          {activeGroup && activeGroup.member_count > 1
            ? ` · ${activeGroup.member_count} members`
            : ""}
        </Text>

        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: completionRate }}
          className="mt-4 overflow-hidden rounded-full bg-white/50"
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
