import { useAuth, useClerk } from "@clerk/expo";
import {
  Redirect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function SSOCallbackScreen() {
  const router = useRouter();
  const clerk = useClerk();
  const { isLoaded, isSignedIn, sessionId } = useAuth({
    treatPendingAsSignedOut: false,
  });
  const params = useLocalSearchParams<{
    created_session_id?: string | string[];
    rotating_token_nonce?: string | string[];
  }>();

  const [recoveryFailed, setRecoveryFailed] = useState(false);

  const createdSessionParam = Array.isArray(params.created_session_id)
    ? params.created_session_id[0]
    : params.created_session_id;

  useEffect(() => {
    if (!isLoaded || isSignedIn) return;

    let cancelled = false;

    console.log("[SSO Callback] waiting", {
      isLoaded,
      isSignedIn,
      createdSessionParam: createdSessionParam ?? null,
    });

    const recoverTimer = setTimeout(async () => {
      if (cancelled) return;

      try {
        await clerk.client?.reload();
        if (cancelled) return;

        const targetSessionId =
          createdSessionParam ||
          clerk.client?.lastActiveSessionId ||
          clerk.client?.sessions?.[0]?.id;

        console.log("[SSO Callback] recovering session:", targetSessionId ?? null);

        if (targetSessionId) {
          await clerk.setActive({ session: targetSessionId });
          return;
        }
      } catch (err) {
        console.warn("SSO callback recovery check failed:", err);
      }
    }, 1000);

    const timeoutTimer = setTimeout(() => {
      if (!cancelled) {
        setRecoveryFailed(true);
      }
    }, 6500);

    return () => {
      cancelled = true;
      clearTimeout(recoverTimer);
      clearTimeout(timeoutTimer);
    };
  }, [isLoaded, isSignedIn, createdSessionParam, clerk]);

  if (isLoaded && (isSignedIn || sessionId)) {
    return <Redirect href="/" />;
  }

  if (recoveryFailed) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-white px-6 dark:bg-[#101E17]">
        <Text className="text-center text-base font-semibold text-gray-900 dark:text-gray-100">
          Sign-in took longer than expected
        </Text>
        <Text className="text-center text-sm text-gray-600 dark:text-gray-400">
          Please return to the sign-in screen and try again.
        </Text>
        <TouchableOpacity
          onPress={() => router.replace("/(auth)/sign-in")}
          activeOpacity={0.8}
          className="mt-2 rounded-xl bg-[#198744] px-6 py-3"
        >
          <Text className="text-sm font-semibold text-white">
            Back to Sign In
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 items-center justify-center gap-3 bg-white px-6 dark:bg-[#101E17]">
      <ActivityIndicator size="large" color="#198744" />
      <Text className="text-[15px] text-gray-700 dark:text-gray-200">
        Signing you in...
      </Text>
    </View>
  );
}
