import { useGroceryStore } from "@/store/grocery-store";
import { useClerk, useUser } from "@clerk/expo";
import * as Device from "expo-device";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as LocalAuthentication from "expo-local-authentication";
import * as Location from "expo-location";
import { cssInterop } from "nativewind";
import { useState } from "react";
import { Alert, Button, ScrollView, Text, View } from "react-native";

cssInterop(Image, { className: "style" });

type LocationState = {
  latitude: number;
  longitude: number;
  place: string;
};

export default function HomeScreen() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const {
    items: groceryItems,
    isLoading: isLoadingGroceries,
    error: groceryError,
    loadItems,
  } = useGroceryStore();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationState | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [biometricStatus, setBiometricStatus] = useState<string>("Not checked");
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission required",
        "Camera access is needed to take a photo.",
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handlePickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Photo library access is needed.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleGetLocation = async () => {
    if (isLocating) return;
    setIsLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert(
          "Permission required",
          "Location access is needed for GPS.",
        );
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      let place = "Unknown area";
      try {
        const addresses = await Location.reverseGeocodeAsync({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        if (addresses[0]) {
          const { city, region, country } = addresses[0];
          place = [city, region, country].filter(Boolean).join(", ") || place;
        }
      } catch {
        // Reverse geocoding can fail offline; keep coordinates.
      }

      setLocation({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        place,
      });
    } finally {
      setIsLocating(false);
    }
  };

  const handleBiometricAuth = async () => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) {
      setBiometricStatus("No biometric hardware available");
      return;
    }

    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!isEnrolled) {
      setBiometricStatus("No fingerprint/face enrolled on device");
      return;
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Verify your identity",
      fallbackLabel: "Use passcode",
    });

    setBiometricStatus(
      result.success
        ? "Verified successfully"
        : `Failed (${result.error ?? "cancelled"})`,
    );
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleTestStore = async () => {
    await loadItems();
    const { items: loaded, error: loadErr } = useGroceryStore.getState();
    console.log("🛒 [Zustand] items:", loaded, "error:", loadErr);
  };

  const deviceSummary =
    `${Device.manufacturer ?? ""} ${Device.modelName ?? "Device"} • ${Device.osName ?? "OS"} ${Device.osVersion ?? ""}`.trim();

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-[#101E17]"
      contentContainerClassName="flex-grow justify-center gap-4 p-5"
    >
      <Text className="text-center text-2xl font-bold text-gray-900 dark:text-gray-50">
        You&apos;re signed in
      </Text>
      <Text className="text-center text-base text-gray-700 dark:text-gray-300">
        {user?.emailAddresses[0]?.emailAddress ?? "User"}
      </Text>
      <Text className="mb-1 text-center text-[13px] text-gray-500 dark:text-gray-400">
        {deviceSummary}
      </Text>

      <View className="gap-2.5 rounded-xl border border-gray-200 bg-white p-4 dark:border-[#264233] dark:bg-[#16291F]">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-50">
          Camera & Photos
        </Text>
        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <Button title="Take Photo" onPress={handleTakePhoto} />
          </View>
          <View className="flex-1">
            <Button title="Pick Photo" onPress={handlePickPhoto} />
          </View>
        </View>
        {photoUri ? (
          <Image
            source={{ uri: photoUri }}
            className="mt-1 h-[180px] w-full rounded-lg"
            contentFit="cover"
          />
        ) : null}
      </View>

      <View className="gap-2.5 rounded-xl border border-gray-200 bg-white p-4 dark:border-[#264233] dark:bg-[#16291F]">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-50">
          GPS Location
        </Text>
        <Button
          title={isLocating ? "Getting location..." : "Get GPS Location"}
          onPress={handleGetLocation}
          disabled={isLocating}
        />
        {location ? (
          <Text className="text-sm text-gray-700 dark:text-gray-300">
            {location.place} ({location.latitude.toFixed(4)},{" "}
            {location.longitude.toFixed(4)})
          </Text>
        ) : null}
      </View>

      <View className="gap-2.5 rounded-xl border border-gray-200 bg-white p-4 dark:border-[#264233] dark:bg-[#16291F]">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-50">
          Biometrics (Fingerprint / Face)
        </Text>
        <Button title="Verify Biometrics" onPress={handleBiometricAuth} />
        <Text className="text-sm text-gray-700 dark:text-gray-300">
          Status: {biometricStatus}
        </Text>
      </View>

      <View className="gap-2.5 rounded-xl border border-gray-200 bg-white p-4 dark:border-[#264233] dark:bg-[#16291F]">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-50">
          Zustand Store Test (Stage 9)
        </Text>
        <Button
          title={
            isLoadingGroceries ? "Loading items..." : "Load Items via Zustand"
          }
          onPress={handleTestStore}
          disabled={isLoadingGroceries}
        />
        {groceryError ? (
          <Text className="text-sm text-red-600 dark:text-red-400">
            Error: {groceryError}
          </Text>
        ) : groceryItems.length > 0 ? (
          <Text className="text-sm text-gray-700 dark:text-gray-300">
            Loaded {groceryItems.length} items:{" "}
            {groceryItems
              .slice(0, 4)
              .map((item) => `${item.name} (${item.quantity})`)
              .join(", ")}
            {groceryItems.length > 4 ? "..." : ""}
          </Text>
        ) : (
          <Text className="text-sm text-gray-500 dark:text-gray-400">
            Tap above to fetch Neon items through /api/items.
          </Text>
        )}
      </View>

      <View className="mt-2">
        <Button
          title={isSigningOut ? "Signing out..." : "Sign out"}
          onPress={handleSignOut}
          disabled={isSigningOut}
          color="#dc2626"
        />
      </View>
    </ScrollView>
  );
}
