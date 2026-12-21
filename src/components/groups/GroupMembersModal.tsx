import type { GroupMember } from "@/types/grocery";
import { FontAwesome6 } from "@expo/vector-icons";
import { Image } from "expo-image";
import { cssInterop } from "nativewind";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

cssInterop(Image, { className: "style" });

type GroupMembersModalProps = {
  visible: boolean;
  groupName: string;
  members: GroupMember[];
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
};

/** Modal listing all members and roles for the active grocery group. */
export default function GroupMembersModal({
  visible,
  groupName,
  members,
  isLoading,
  error,
  onClose,
}: GroupMembersModalProps) {
  const isDark = useColorScheme() === "dark";
  const accentColor = isDark ? "#34D399" : "#15803D";
  const mutedIconColor = isDark ? "#9DB8AA" : "#486856";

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
                {groupName} Members
              </Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">
                Only listed members can view or edit items in this group.
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-muted"
            >
              <FontAwesome6 name="xmark" size={14} color={mutedIconColor} />
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View className="items-center py-8">
              <ActivityIndicator size="large" color={accentColor} />
              <Text className="mt-2.5 text-xs text-muted-foreground">
                Loading members...
              </Text>
            </View>
          ) : error ? (
            <View className="mt-4 rounded-2xl bg-destructive px-4 py-3">
              <Text className="text-xs text-destructive-foreground">
                {error}
              </Text>
            </View>
          ) : (
            <ScrollView
              className="mt-4"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 10 }}
            >
              {members.map((member) => {
                const initial = (
                  member.displayName.trim()[0] ?? "M"
                ).toUpperCase();
                return (
                  <View
                    key={member.userId}
                    className="flex-row items-center gap-3 rounded-2xl border border-border bg-background px-3.5 py-2.5"
                  >
                    {member.imageUrl ? (
                      <View className="size-10 overflow-hidden rounded-xl bg-secondary">
                        <Image
                          source={{ uri: member.imageUrl }}
                          className="h-full w-full"
                          contentFit="cover"
                        />
                      </View>
                    ) : (
                      <View className="size-10 items-center justify-center rounded-xl bg-secondary">
                        <Text className="text-base font-bold text-secondary-foreground">
                          {initial}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-sm font-bold text-foreground"
                      >
                        {member.displayName}
                      </Text>
                      {member.email ? (
                        <Text
                          numberOfLines={1}
                          className="text-xs text-muted-foreground"
                        >
                          {member.email}
                        </Text>
                      ) : null}
                    </View>

                    <View
                      className={`rounded-full px-2.5 py-1 ${
                        member.role === "owner" ? "bg-secondary" : "bg-muted"
                      }`}
                    >
                      <Text
                        className={`text-[11px] font-bold capitalize ${
                          member.role === "owner"
                            ? "text-secondary-foreground"
                            : "text-muted-foreground"
                        }`}
                      >
                        {member.role}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}
