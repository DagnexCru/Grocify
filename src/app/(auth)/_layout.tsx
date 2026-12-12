import { Stack } from "expo-router";

export const unstable_settings = {
  anchor: "sign-in",
};

export default function AuthRoutesLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
