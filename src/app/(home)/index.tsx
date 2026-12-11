import { useClerk, useUser } from "@clerk/expo";
import * as Device from "expo-device";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as LocalAuthentication from "expo-local-authentication";
import * as Location from "expo-location";
import { useState } from "react";
import {
  Alert,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type LocationState = {
  latitude: number;
  longitude: number;
  place: string;
};

export default function HomeScreen() {
  const { user } = useUser();
  const { signOut } = useClerk();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationState | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [biometricStatus, setBiometricStatus] = useState<string>("Not checked");
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Camera access is needed to take a photo.");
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
        Alert.alert("Permission required", "Location access is needed for GPS.");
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
      result.success ? "Verified successfully" : `Failed (${result.error ?? "cancelled"})`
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

  const deviceSummary = `${Device.manufacturer ?? ""} ${Device.modelName ?? "Device"} • ${Device.osName ?? "OS"} ${Device.osVersion ?? ""}`.trim();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>You&apos;re signed in</Text>
      <Text style={styles.subtitle}>
        {user?.emailAddresses[0]?.emailAddress ?? "User"}
      </Text>
      <Text style={styles.meta}>{deviceSummary}</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Camera & Photos</Text>
        <View style={styles.row}>
          <View style={styles.flexButton}>
            <Button title="Take Photo" onPress={handleTakePhoto} />
          </View>
          <View style={styles.flexButton}>
            <Button title="Pick Photo" onPress={handlePickPhoto} />
          </View>
        </View>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.previewImage} contentFit="cover" />
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>GPS Location</Text>
        <Button
          title={isLocating ? "Getting location..." : "Get GPS Location"}
          onPress={handleGetLocation}
          disabled={isLocating}
        />
        {location ? (
          <Text style={styles.resultText}>
            {location.place} ({location.latitude.toFixed(4)}, {location.longitude.toFixed(4)})
          </Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Biometrics (Fingerprint / Face)</Text>
        <Button title="Verify Biometrics" onPress={handleBiometricAuth} />
        <Text style={styles.resultText}>Status: {biometricStatus}</Text>
      </View>

      <View style={styles.signOutWrapper}>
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

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    gap: 16,
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#374151",
    textAlign: "center",
  },
  meta: {
    fontSize: 13,
    color: "#6b7280",
    textAlign: "center",
    marginBottom: 4,
  },
  card: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 16,
    gap: 10,
    backgroundColor: "#ffffff",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  flexButton: {
    flex: 1,
  },
  previewImage: {
    width: "100%",
    height: 180,
    borderRadius: 8,
    marginTop: 4,
  },
  resultText: {
    fontSize: 14,
    color: "#374151",
  },
  signOutWrapper: {
    marginTop: 8,
  },
});
