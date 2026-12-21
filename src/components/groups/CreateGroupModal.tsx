import { useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

type CreateGroupModalProps = {
  visible: boolean;
  onClose: () => void;
};

/** Modal for creating a new shared grocery group. */
export default function CreateGroupModal({
  visible,
  onClose,
}: CreateGroupModalProps) {
  const createGroup = useGroceryStore((state) => state.createGroup);
  const isDark = useColorScheme() === "dark";

  const [groupName, setGroupName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const mutedIconColor = isDark ? "#9DB8AA" : "#486856";
  const placeholderColor = isDark ? "#769184" : "#8AA397";
  const primaryIconColor = isDark ? "#0A2416" : "#FFFFFF";

  const handleClose = () => {
    if (isSubmitting) return;
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    const trimmed = groupName.trim();
    if (!trimmed) {
      setError("Please enter a group name.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await createGroup(trimmed);
      setGroupName("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create group.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center bg-black/55 px-5 py-10"
      >
        <Pressable className="absolute inset-0" onPress={handleClose} />

        <View className="rounded-3xl border border-border bg-card p-5">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-extrabold text-foreground">
              Create Shared Group
            </Text>
            <TouchableOpacity
              onPress={handleClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-muted"
            >
              <FontAwesome6 name="xmark" size={14} color={mutedIconColor} />
            </TouchableOpacity>
          </View>

          <Text className="mt-1 text-xs text-muted-foreground">
            Create a separate list for your family, roommates, or event and
            invite others with a code.
          </Text>

          <TextInput
            value={groupName}
            onChangeText={setGroupName}
            placeholder="e.g. Family Home, Weekend BBQ"
            placeholderTextColor={placeholderColor}
            maxLength={40}
            autoFocus
            className="mt-4 rounded-2xl border border-input bg-background px-4 py-3 text-base text-foreground"
          />

          {error ? (
            <View className="mt-3 rounded-2xl bg-destructive px-3.5 py-2.5">
              <Text className="text-xs font-medium text-destructive-foreground">
                {error}
              </Text>
            </View>
          ) : null}

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={isSubmitting}
            onPress={() => void handleSubmit()}
            className="mt-4 flex-row items-center justify-center gap-2 rounded-2xl bg-primary py-3.5"
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={primaryIconColor} />
            ) : (
              <Text className="text-sm font-bold text-primary-foreground">
                Create Group
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
