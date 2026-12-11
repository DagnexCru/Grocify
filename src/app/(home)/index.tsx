import { useClerk, useUser } from "@clerk/expo";
import { useState } from "react";
import { Button, StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {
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
    <View style={styles.container}>
      <Text style={styles.title}>You&apos;re signed in</Text>
      <Text style={styles.subtitle}>
        Hello, {user?.emailAddresses[0]?.emailAddress ?? "User"}
      </Text>
      <Button
        title={isSigningOut ? "Signing out..." : "Sign out"}
        onPress={handleSignOut}
        disabled={isSigningOut}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
  },
  subtitle: {
    fontSize: 16,
    color: "#4b5563",
    marginBottom: 8,
  },
});
