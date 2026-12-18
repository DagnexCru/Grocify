import { GroceryGroup, useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

type GroupSwitcherModalProps = {
  visible: boolean;
  onClose: () => void;
};

/** Modal for switching the active personal or shared grocery group. */
export default function GroupSwitcherModal({
  visible,
  onClose,
}: GroupSwitcherModalProps) {
  const groups = useGroceryStore((state) => state.groups);
  const activeGroupId = useGroceryStore((state) => state.activeGroupId);
  const setActiveGroup = useGroceryStore((state) => state.setActiveGroup);
  const isDark = useColorScheme() === "dark";

  const accentColor = isDark ? "#34D399" : "#15803D";
  const closeColor = isDark ? "#9DB8AA" : "#486856";

  const handleSelect = (group: GroceryGroup) => {
    onClose();
    if (group.id !== activeGroupId) {
      void setActiveGroup(group.id);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-center bg-black/55 px-5 py-10">
        <Pressable className="absolute inset-0" onPress={onClose} />

        <View className="max-h-[75%] overflow-hidden rounded-3xl border border-border bg-card p-5">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-lg font-extrabold text-foreground">
                Switch Grocery List
              </Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">
                Items are isolated per group. Select a list to view or edit.
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Close group switcher"
              onPress={onClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-muted"
            >
              <FontAwesome6 name="xmark" size={14} color={closeColor} />
            </TouchableOpacity>
          </View>

          <ScrollView
            className="mt-4"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 10 }}
          >
            {groups.map((group) => {
              const isSelected = group.id === activeGroupId;
              return (
                <TouchableOpacity
                  key={group.id}
                  activeOpacity={0.8}
                  onPress={() => handleSelect(group)}
                  className={`flex-row items-center justify-between rounded-2xl border px-4 py-3.5 ${
                    isSelected
                      ? "border-primary bg-secondary"
                      : "border-border bg-background"
                  }`}
                >
                  <View className="flex-1 pr-3">
                    <Text
                      numberOfLines={1}
                      className="text-base font-bold text-foreground"
                    >
                      {group.name}
                    </Text>
                    <Text className="mt-0.5 text-xs text-muted-foreground">
                      {group.member_count}{" "}
                      {group.member_count === 1 ? "member" : "members"} · Code{" "}
                      {group.invite_code}
                    </Text>
                  </View>

                  {isSelected ? (
                    <FontAwesome6
                      name="circle-check"
                      size={18}
                      color={accentColor}
                    />
                  ) : (
                    <View className="rounded-full bg-muted px-2.5 py-1">
                      <Text className="text-[11px] font-semibold capitalize text-muted-foreground">
                        {group.role}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
