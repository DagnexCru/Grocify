import { useClerk, useUser } from "@clerk/expo";
import { FontAwesome6 } from "@expo/vector-icons";
import { Image } from "expo-image";
import { cssInterop } from "nativewind";
import { useState } from "react";
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

cssInterop(Image, { className: "style" });

/** Displays signed-in Clerk user details (with initials avatar fallback) and a sign-out action. */
export default function UserProfile() {
  const { signOut } = useClerk();
  const { user } = useUser();
  const isDark = useColorScheme() === "dark";
  const [isSigningOut, setIsSigningOut] = useState(false);

  const email =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress ??
    "";
  const displayName = user?.fullName || (email ? email.split("@")[0] : "User");
  const initial = (displayName.trim()[0] ?? "U").toUpperCase();
  const logoutIconColor = isDark ? "#F87171" : "#D45F58";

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
    <View className="rounded-3xl border border-border bg-card p-4">
      <View className="flex-row items-center gap-3">
        {user?.imageUrl ? (
          <View className="size-12 overflow-hidden rounded-2xl bg-secondary">
            <Image
              source={{ uri: user.imageUrl }}
              className="h-full w-full"
              contentFit="cover"
            />
          </View>
        ) : (
          <View className="size-12 items-center justify-center rounded-2xl bg-[#0263B5]">
            <Text className="text-xl font-bold text-white">{initial}</Text>
          </View>
        )}

        <View className="flex-1">
          <Text className="text-xs uppercase tracking-[1px] text-muted-foreground">
            Signed in as
          </Text>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="mt-0.5 text-lg font-bold text-foreground"
          >
            {displayName}
          </Text>
          {email ? (
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="text-sm text-muted-foreground"
            >
              {email}
            </Text>
          ) : null}
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          activeOpacity={0.75}
          disabled={isSigningOut}
          onPress={handleSignOut}
          className="h-9 w-9 items-center justify-center rounded-xl bg-destructive"
        >
          {isSigningOut ? (
            <ActivityIndicator size="small" color={logoutIconColor} />
          ) : (
            <FontAwesome6
              name="right-from-bracket"
              size={13}
              color={logoutIconColor}
            />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
