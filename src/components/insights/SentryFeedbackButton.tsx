import { useUser } from "@clerk/expo";
import { FontAwesome6 } from "@expo/vector-icons";
import * as Sentry from "@sentry/react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Floating feedback pill with a theme-matched Sentry feedback modal. */
export default function SentryFeedbackButton() {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === "dark";
  const { user } = useUser();

  const defaultName = user?.fullName?.trim() ?? "";
  const defaultEmail =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress ??
    "";

  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);

  const iconColor = isDark ? "#E2F3E7" : "#133A25";
  const placeholderColor = isDark ? "#87A495" : "#6F8C7D";
  const accentIconColor = isDark ? "#34D399" : "#15803D";
  const closeIconColor = isDark ? "#9DB8AA" : "#486856";

  const handleOpen = () => {
    setName((prev) => prev || defaultName);
    setEmail((prev) => prev || defaultEmail);
    setFormError(null);
    setIsSent(false);
    setIsOpen(true);
  };

  const handleClose = () => {
    setFormError(null);
    setIsSent(false);
    setIsOpen(false);
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedDescription = description.trim();

    if (!trimmedDescription) {
      setFormError("Please describe the bug or share your feedback.");
      return;
    }

    if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
      setFormError("Please enter a valid email address.");
      return;
    }

    if (!Sentry.getClient()) {
      setFormError("Sentry is not configured in this build.");
      return;
    }

    setFormError(null);

    try {
      Sentry.captureFeedback({
        message: trimmedDescription,
        name: trimmedName || undefined,
        email: trimmedEmail || undefined,
        associatedEventId: Sentry.lastEventId(),
        source: "widget",
      });
      setDescription("");
      setIsSent(true);
    } catch (error) {
      console.error("Failed to send Sentry feedback:", error);
      setFormError("Could not send feedback right now. Please try again.");
    }
  };

  return (
    <>
      <View
        style={{
          position: "absolute",
          right: 16,
          zIndex: 50,
          bottom: Platform.OS === "ios" ? insets.bottom + 90 : 16,
        }}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Send feedback"
          activeOpacity={0.8}
          onPress={handleOpen}
          className="flex-row items-center gap-2 rounded-full border border-border bg-card px-4 py-3"
        >
          <FontAwesome6 name="comment-dots" size={14} color={iconColor} />
          <Text className="text-sm font-semibold text-foreground">Feedback</Text>
        </TouchableOpacity>
      </View>

      <Modal
        transparent
        visible={isOpen}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleClose}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 justify-center bg-black/65 px-5"
        >
          <Pressable onPress={handleClose} className="absolute inset-0" />

          <View className="w-full max-w-md self-center overflow-hidden rounded-3xl border border-border bg-card">
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 20, gap: 14 }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-2xl bg-secondary">
                    <FontAwesome6
                      name={isSent ? "circle-check" : "comment-dots"}
                      size={17}
                      color={accentIconColor}
                    />
                  </View>
                  <View>
                    <Text className="text-lg font-bold text-card-foreground">
                      {isSent ? "Feedback sent" : "Report a Bug"}
                    </Text>
                    <Text className="text-xs text-muted-foreground">
                      Sent directly to Sentry Issues
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Close feedback form"
                  activeOpacity={0.75}
                  onPress={handleClose}
                  className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-background"
                >
                  <FontAwesome6 name="xmark" size={14} color={closeIconColor} />
                </TouchableOpacity>
              </View>

              {isSent ? (
                <View className="gap-4 py-2">
                  <Text className="text-sm leading-5 text-muted-foreground">
                    Thank you! Your report has been recorded and will appear in
                    your Sentry Feedback dashboard shortly.
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Done"
                    activeOpacity={0.85}
                    onPress={handleClose}
                    className="items-center rounded-2xl bg-primary py-3.5"
                  >
                    <Text className="text-base font-semibold text-primary-foreground">
                      Done
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <View className="gap-1.5">
                    <Text className="text-sm font-medium text-card-foreground">
                      Name
                    </Text>
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Your Name"
                      placeholderTextColor={placeholderColor}
                      autoCorrect={false}
                      className="rounded-2xl border border-input bg-background px-4 py-3 text-base text-foreground"
                    />
                  </View>

                  <View className="gap-1.5">
                    <Text className="text-sm font-medium text-card-foreground">
                      Email
                    </Text>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="your.email@example.org"
                      placeholderTextColor={placeholderColor}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      className="rounded-2xl border border-input bg-background px-4 py-3 text-base text-foreground"
                    />
                  </View>

                  <View className="gap-1.5">
                    <Text className="text-sm font-medium text-card-foreground">
                      Description (required)
                    </Text>
                    <TextInput
                      value={description}
                      onChangeText={(value) => {
                        setDescription(value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="What's the bug? What did you expect?"
                      placeholderTextColor={placeholderColor}
                      multiline
                      textAlignVertical="top"
                      className="min-h-[104px] rounded-2xl border border-input bg-background px-4 py-3 text-base text-foreground"
                    />
                  </View>

                  {formError ? (
                    <Text className="text-xs font-medium text-destructive-foreground">
                      {formError}
                    </Text>
                  ) : null}

                  <View className="flex-row gap-3 pt-1">
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Cancel"
                      activeOpacity={0.8}
                      onPress={handleClose}
                      className="flex-1 items-center rounded-2xl border border-border bg-secondary py-3.5"
                    >
                      <Text className="text-sm font-semibold text-secondary-foreground">
                        Cancel
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Send Bug Report"
                      activeOpacity={0.85}
                      onPress={handleSubmit}
                      className="flex-1 items-center rounded-2xl bg-primary py-3.5"
                    >
                      <Text className="text-sm font-semibold text-primary-foreground">
                        Send Bug Report
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
