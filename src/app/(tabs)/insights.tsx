import TabScreenBackground from "@/components/TabScreenBackground";
import { useClerk, useUser } from "@clerk/expo";
import { cssInterop } from "nativewind";
import { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

cssInterop(SafeAreaView, { className: "style" });

export default function InsightsScreen() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <TabScreenBackground />
      <View className="flex-1 justify-center gap-4 px-5">
        <View className="rounded-3xl border border-border bg-card p-6">
          <Text className="text-xs font-semibold uppercase tracking-[1px] text-primary">
            Insights
          </Text>
          <Text className="mt-1 text-2xl font-bold text-card-foreground">
            Insights Screen
          </Text>
          <Text className="mt-2 text-sm text-muted-foreground">
            Signed in as {user?.emailAddresses[0]?.emailAddress ?? "User"}
          </Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            Analytics, clear completed items, and feedback will be built here next.
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          disabled={isSigningOut}
          onPress={handleSignOut}
          className="items-center rounded-2xl bg-destructive px-5 py-3.5"
        >
          <Text className="text-sm font-semibold text-destructive-foreground">
            {isSigningOut ? "Signing out..." : "Sign out"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
