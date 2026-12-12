import { View } from "react-native";

/** Shared decorative circles rendered behind tab screen content without blocking touches. */
export default function TabScreenBackground() {
  return (
    <>
      <View
        pointerEvents="none"
        className="absolute -left-24 -top-10 h-64 w-64 rounded-full bg-accent"
      />
      <View
        pointerEvents="none"
        className="absolute -right-20 top-20 h-72 w-72 rounded-full bg-secondary"
      />
    </>
  );
}
