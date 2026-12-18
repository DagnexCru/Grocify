import "../../global.css";
import { setAuthTokenGetter, useGroceryStore } from "@/store/grocery-store";
import { ClerkProvider, useAuth, useUser } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import * as Sentry from "@sentry/react-native";
import { Stack } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn: sentryDsn,
  enabled: Boolean(sentryDsn),
  sendDefaultPii: true,
  enableLogs: true,
  integrations: [Sentry.feedbackIntegration()],
});

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

if (!publishableKey) {
  throw new Error("Add your Clerk Publishable Key to the .env file");
}

function RootNavigator() {
  const { isLoaded, isSignedIn, getToken } = useAuth({
    treatPendingAsSignedOut: false,
  });
  const { user } = useUser();
  const loadedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;

    setAuthTokenGetter(isSignedIn ? () => getToken() : null);

    if (isSignedIn && user) {
      const email =
        user.primaryEmailAddress?.emailAddress ??
        user.emailAddresses?.[0]?.emailAddress;
      Sentry.setUser({
        id: user.id,
        email,
        username: user.fullName ?? undefined,
      });

      if (loadedUserIdRef.current !== user.id) {
        loadedUserIdRef.current = user.id;
        void useGroceryStore.getState().loadWorkspace();
      }
    } else {
      Sentry.setUser(null);
      if (loadedUserIdRef.current !== null) {
        loadedUserIdRef.current = null;
        useGroceryStore.getState().resetStore();
      }
    }
  }, [getToken, isLoaded, isSignedIn, user]);

  if (!isLoaded) {
    return (
      <View className="flex-1 items-center justify-center gap-2.5 bg-white dark:bg-[#101E17]">
        <ActivityIndicator size="large" color="#198744" />
        <Text className="text-base text-gray-700 dark:text-gray-200">
          Loading...
        </Text>
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={Boolean(isSignedIn)}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Screen name="sso-callback" />
    </Stack>
  );
}

export default Sentry.wrap(function RootLayout() {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <KeyboardProvider>
        <RootNavigator />
      </KeyboardProvider>
    </ClerkProvider>
  );
});
