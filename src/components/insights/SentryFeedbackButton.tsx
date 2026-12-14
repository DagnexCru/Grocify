import { FontAwesome6 } from "@expo/vector-icons";
import * as Sentry from "@sentry/react-native";
import { Text, TouchableOpacity, useColorScheme, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Floating feedback pill that opens Sentry's user feedback form on tap. */
export default function SentryFeedbackButton() {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === "dark";

  const iconColor = isDark ? "#E2F3E7" : "#133A25";

  return (
    <View
      style={{
        position: "absolute",
        right: 16,
        zIndex: 50,
        bottom: insets.bottom + 90,
      }}
    >
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Send feedback"
        activeOpacity={0.8}
        onPress={() => Sentry.showFeedbackForm()}
        className="flex-row items-center gap-2 rounded-full border border-border bg-card px-4 py-3"
      >
        <FontAwesome6 name="comment-dots" size={14} color={iconColor} />
        <Text className="text-sm font-semibold text-foreground">Feedback</Text>
      </TouchableOpacity>
    </View>
  );
}
