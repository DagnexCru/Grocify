import { getClerkErrorMessage } from "@/lib/clerkError";
import { useSignUp } from "@clerk/expo";
import { Link } from "expo-router";
import { useState } from "react";
import { Button, StyleSheet, Text, TextInput, View } from "react-native";

export default function SignUpScreen() {
  const { signUp } = useSignUp();

  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSignUp = async () => {
    if (isSubmitting) return;
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const { error } = await signUp.password({
        emailAddress: emailAddress.trim(),
        password,
      });
      if (error) {
        console.error("SIGNUP ERROR:", JSON.stringify(error, null, 2));
        setErrorMessage(getClerkErrorMessage(error));
        return;
      }

      const { error: sendError } = await signUp.verifications.sendEmailCode();
      if (sendError) {
        console.error("SEND ERROR:", JSON.stringify(sendError, null, 2));
        setErrorMessage(getClerkErrorMessage(sendError));
        return;
      }

      setIsVerifying(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async () => {
    if (isSubmitting) return;
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const { error } = await signUp.verifications.verifyEmailCode({
        code: code.trim(),
      });
      if (error) {
        console.error("VERIFY ERROR:", JSON.stringify(error, null, 2));
        setErrorMessage(getClerkErrorMessage(error));
        return;
      }

      const { error: finalizeError } = await signUp.finalize();
      if (finalizeError) {
        console.error(
          "FINALIZE ERROR:",
          getClerkErrorMessage(finalizeError),
          "status:",
          signUp.status,
          "missingFields:",
          signUp.missingFields
        );
        setErrorMessage(getClerkErrorMessage(finalizeError));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isVerifying) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Verify your email</Text>
        <TextInput
          style={styles.input}
          value={code}
          placeholder="Enter your verification code"
          onChangeText={setCode}
          keyboardType="numeric"
        />
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
        <Button
          title={isSubmitting ? "Verifying..." : "Verify"}
          onPress={handleVerify}
          disabled={isSubmitting}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sign up</Text>
      <TextInput
        style={styles.input}
        autoCapitalize="none"
        value={emailAddress}
        placeholder="Enter email"
        onChangeText={setEmailAddress}
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        value={password}
        placeholder="Enter password"
        secureTextEntry={true}
        onChangeText={setPassword}
      />
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
      <Button
        title={isSubmitting ? "Signing up..." : "Sign up"}
        onPress={handleSignUp}
        disabled={isSubmitting}
      />
      <View style={styles.footer}>
        <Text>Already have an account? </Text>
        <Link href="/sign-in" style={styles.link}>
          Sign in
        </Link>
      </View>
      <View nativeID="clerk-captcha" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 12,
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  error: {
    color: "#dc2626",
    fontSize: 14,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 8,
  },
  link: {
    color: "#2563eb",
    fontWeight: "600",
  },
});
