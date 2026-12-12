import { getClerkErrorMessage } from "@/lib/clerkError";
import { useAuth, useClerk } from "@clerk/expo";
import { useSSO } from "@clerk/expo/experimental";
import { Ionicons } from "@expo/vector-icons";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { Redirect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { cssInterop } from "nativewind";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

cssInterop(Image, { className: "style" });
cssInterop(SafeAreaView, { className: "style" });

WebBrowser.maybeCompleteAuthSession();

type ProviderStrategy = "oauth_google" | "oauth_github" | "oauth_apple";

type ProviderConfig = {
  strategy: ProviderStrategy;
  label: string;
  iconName: keyof typeof Ionicons.glyphMap;
  featured?: boolean;
};

const PROVIDERS: ProviderConfig[] = [
  {
    strategy: "oauth_google",
    label: "Continue with Google",
    iconName: "logo-google",
  },
  {
    strategy: "oauth_github",
    label: "Continue with GitHub",
    iconName: "logo-github",
  },
  {
    strategy: "oauth_apple",
    label: "Continue with Apple",
    iconName: "logo-apple",
    featured: true,
  },
];

function getSSORedirectUrl(): string {
  const linkingUri = Constants.linkingUri ?? "";
  const experienceUrl = Constants.experienceUrl ?? "";
  const expoGoBase = [linkingUri, experienceUrl].find(
    (u) => u.startsWith("exp://") || u.startsWith("exps://")
  );

  if (expoGoBase) {
    const cleanBase = expoGoBase.replace(/\/--\/?$/, "").replace(/\/$/, "");
    return `${cleanBase}/--/sso-callback`;
  }

  const isExpoGo =
    Constants.appOwnership === "expo" ||
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
    Boolean(Constants.expoGoConfig);

  if (isExpoGo && Constants.expoConfig?.hostUri) {
    const hostUri = Constants.expoConfig.hostUri;
    const protocol =
      hostUri.includes(".expo.app") || hostUri.includes(".exp.direct")
        ? "exps"
        : "exp";
    return `${protocol}://${hostUri}/--/sso-callback`;
  }

  return Linking.createURL("sso-callback");
}

function isSessionExistsError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  if ("errors" in err && Array.isArray(err.errors)) {
    return err.errors.some(
      (e) =>
        e &&
        typeof e === "object" &&
        "code" in e &&
        (e.code === "session_exists" || e.code === "identifier_already_signed_in")
    );
  }
  return false;
}

export default function SignInScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const { isSignedIn } = useAuth({ treatPendingAsSignedOut: false });
  const clerk = useClerk();
  const { startSSOFlow } = useSSO();

  const [activeStrategy, setActiveStrategy] = useState<ProviderStrategy | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState("");

  if (isSignedIn) {
    return <Redirect href="/" />;
  }

  const runSSOFlowOnce = async (strategy: ProviderStrategy) => {
    const redirectUrl = getSSORedirectUrl();
    console.log("[SSO] 1. start", { strategy, redirectUrl });

    const result = await startSSOFlow({
      strategy,
      redirectUrl,
      oidcPrompt: strategy === "oauth_google" ? "select_account" : undefined,
    });

    console.log("[SSO] 2. result", {
      authType: result.authSessionResult?.type ?? null,
      createdSessionId: result.createdSessionId ?? null,
      signInStatus: result.signIn?.status ?? null,
      signUpStatus: result.signUp?.status ?? null,
    });

    const sessionId =
      result.createdSessionId ??
      result.signUp?.createdSessionId ??
      result.signIn?.createdSessionId ??
      result.signIn?.existingSession?.sessionId;

    if (sessionId) {
      console.log("[SSO] 3. activating session:", sessionId);
      await clerk.setActive({ session: sessionId });
      router.replace("/");
      return;
    }

    if (
      result.authSessionResult &&
      result.authSessionResult.type !== "success" &&
      result.authSessionResult.type !== "cancel" &&
      result.authSessionResult.type !== "dismiss"
    ) {
      setErrorMessage("Authentication was not completed. Please try again.");
    }
  };

  const handleOAuthSignIn = async (strategy: ProviderStrategy) => {
    if (activeStrategy) return;
    setErrorMessage("");
    setActiveStrategy(strategy);

    try {
      await runSSOFlowOnce(strategy);
    } catch (err) {
      if (isSessionExistsError(err)) {
        try {
          await clerk.client?.reload();
          const existingSessionId = clerk.client?.sessions?.[0]?.id;
          if (existingSessionId) {
            await clerk.setActive({ session: existingSessionId });
            router.replace("/");
            return;
          }
          await clerk.signOut();
          await runSSOFlowOnce(strategy);
          return;
        } catch (retryErr) {
          console.error("SSO RETRY ERROR:", JSON.stringify(retryErr, null, 2));
          setErrorMessage(getClerkErrorMessage(retryErr));
          return;
        }
      }

      console.error("SSO ERROR:", JSON.stringify(err, null, 2));
      setErrorMessage(getClerkErrorMessage(err));
    } finally {
      setActiveStrategy(null);
    }
  };

  return (
    <SafeAreaView
      className="flex-1 bg-[#198744] dark:bg-[#1A3124]"
      edges={["top"]}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerClassName="flex-grow"
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Hero Branding Section */}
        <View className="items-center overflow-hidden px-6 pb-6 pt-[18px]">
          <View className="absolute -left-[50px] -top-10 h-[180px] w-[180px] rounded-full bg-white/[0.08] dark:bg-white/[0.04]" />
          <View className="absolute -right-[70px] top-10 h-[220px] w-[220px] rounded-full bg-white/[0.08] dark:bg-white/[0.04]" />

          <Text
            className="text-[32px] font-extrabold tracking-[2px] text-white"
            style={{
              fontFamily: Platform.OS === "ios" ? "Courier-Bold" : "serif",
            }}
          >
            GROCIFY
          </Text>
          <Text className="mb-[18px] mt-1 text-[13px] font-medium text-[#DCFCE7] dark:text-[#A7C4B5]">
            Plan smarter. Shop happier.
          </Text>

          <View className="aspect-[1.08] w-full max-w-[320px] overflow-hidden rounded-[24px] border border-white/[0.22] bg-[#1C8A47] dark:border-white/10 dark:bg-[#2B4436]">
            <Image
              source={
                isDark
                  ? require("@/assets/images/grocify-hero-dark.jpg")
                  : require("@/assets/images/grocify-hero.jpg")
              }
              className="h-full w-full"
              contentFit="cover"
            />
          </View>
        </View>

        {/* Bottom Auth Sheet */}
        <View className="flex-1 items-center rounded-t-[32px] bg-white px-[22px] pb-7 pt-6 dark:bg-[#101E17]">
          <View className="mb-3 rounded-full bg-[#DCFCE7] px-3.5 py-1.5 dark:bg-[#213A2C]">
            <Text className="text-[11px] font-bold tracking-[1.2px] text-[#15803D] dark:text-[#A7F3D0]">
              WELCOME BACK
            </Text>
          </View>

          <Text className="mb-5 px-2.5 text-center text-[13.5px] leading-5 text-gray-600 dark:text-gray-400">
            Choose a social provider and jump right into your personalized
            grocery experience.
          </Text>

          {errorMessage ? (
            <View className="mb-3.5 w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 dark:border-red-400/35 dark:bg-red-700/[0.18]">
              <Text className="text-center text-[13px] text-red-700 dark:text-red-300">
                {errorMessage}
              </Text>
            </View>
          ) : null}

          <View className="w-full gap-3">
            {PROVIDERS.map((provider) => {
              const isLoading = activeStrategy === provider.strategy;
              const isFeatured = Boolean(provider.featured);
              const isDimmed = activeStrategy !== null && !isLoading;

              const iconColor =
                provider.strategy === "oauth_google"
                  ? "#EA4335"
                  : isFeatured
                    ? "#0F2D1E"
                    : "#111827";

              const spinnerColor = isFeatured
                ? isDark
                  ? "#0F2D1E"
                  : "#FFFFFF"
                : isDark
                  ? "#F9FAFB"
                  : "#111827";

              const chevronColor = isFeatured
                ? isDark
                  ? "#4B5563"
                  : "rgba(255, 255, 255, 0.8)"
                : isDark
                  ? "#6B7280"
                  : "#9CA3AF";

              return (
                <TouchableOpacity
                  key={provider.strategy}
                  onPress={() => handleOAuthSignIn(provider.strategy)}
                  disabled={activeStrategy !== null}
                  activeOpacity={0.8}
                  className={[
                    "h-[54px] w-full flex-row items-center justify-between rounded-[14px] border px-3.5",
                    isFeatured
                      ? "border-[#0F2D1E] bg-[#0F2D1E] dark:border-[#ECFDF5] dark:bg-[#ECFDF5]"
                      : "border-gray-200 bg-white dark:border-[#264233] dark:bg-[#16291F]",
                    isDimmed ? "opacity-60" : "opacity-100",
                  ].join(" ")}
                >
                  <View className="flex-row items-center gap-3">
                    <View
                      className={[
                        "h-[30px] w-[30px] items-center justify-center rounded-full",
                        isFeatured
                          ? "bg-white"
                          : "bg-gray-100 dark:bg-white",
                      ].join(" ")}
                    >
                      <Ionicons
                        name={provider.iconName}
                        size={18}
                        color={iconColor}
                      />
                    </View>
                    <Text
                      className={[
                        "text-[15px] font-semibold",
                        isFeatured
                          ? "text-white dark:text-[#0F2D1E]"
                          : "text-gray-900 dark:text-gray-50",
                      ].join(" ")}
                    >
                      {provider.label}
                    </Text>
                  </View>

                  {isLoading ? (
                    <ActivityIndicator size="small" color={spinnerColor} />
                  ) : (
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={chevronColor}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <Text className="mt-5 text-center text-[11.5px] text-gray-500 dark:text-[#8FA89B]">
            By continuing, you agree to our Terms and Privacy Policy.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
