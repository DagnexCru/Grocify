import TabScreenBackground from "@/components/TabScreenBackground";
import { cssInterop } from "nativewind";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

cssInterop(SafeAreaView, { className: "style" });

export default function PlannerScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <TabScreenBackground />
      <View className="flex-1 justify-center px-5">
        <View className="rounded-3xl border border-border bg-card p-6">
          <Text className="text-xs font-semibold uppercase tracking-[1px] text-primary">
            Planner
          </Text>
          <Text className="mt-1 text-2xl font-bold text-card-foreground">
            Planner Screen
          </Text>
          <Text className="mt-2 text-sm text-muted-foreground">
            The grocery creation form will be built here in the next chapter.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
