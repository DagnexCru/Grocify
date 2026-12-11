import { getClerkErrorMessage } from "@/lib/clerkError";
import { useSignIn } from "@clerk/expo";
import { Link } from "expo-router";
import { useState } from "react";
import { Button, StyleSheet, Text, TextInput, View } from "react-native";

export default function SignInScreen() {
  const { signIn } = useSignIn();

  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showEmailCode, setShowEmailCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSignIn = async () => {
    if (isSubmitting) return;
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const { error } = await signIn.password({
        emailAddress: emailAddress.trim(),
        password,
      });
      if (error) {
        console.error("SIGNIN ERROR:", JSON.stringify(error, null, 2));
        setErrorMessage(getClerkErrorMessage(error));
        return;
      }

      if (signIn.status === "complete") {
        const { error: finalizeError } = await signIn.finalize();
        if (finalizeError) {
          setErrorMessage(getClerkErrorMessage(finalizeError));
        }
        return;
      }

      if (
        signIn.status === "needs_second_factor" ||
        signIn.status === "needs_client_trust"
      ) {
        const supportsEmailCode = signIn.supportedSecondFactors?.some(
          (factor) => factor.strategy === "email_code"
        );
        if (supportsEmailCode) {
          const { error: sendError } = await signIn.mfa.sendEmailCode();
          if (sendError) {
            setErrorMessage(getClerkErrorMessage(sendError));
            return;
          }
          setShowEmailCode(true);
          return;
        }
      }

      setErrorMessage(`Sign-in incomplete (status: ${signIn.status}).`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyCode = async () => {
    if (isSubmitting) return;
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const { error } = await signIn.mfa.verifyEmailCode({
        code: code.trim(),
      });
      if (error) {
        setErrorMessage(getClerkErrorMessage(error));
        return;
      }

      if (signIn.status === "complete") {
        const { error: finalizeError } = await signIn.finalize();
        if (finalizeError) {
          setErrorMessage(getClerkErrorMessage(finalizeError));
        }
      } else {
        setErrorMessage(`Sign-in incomplete (status: ${signIn.status}).`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (showEmailCode) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Verify your email</Text>
        <TextInput
          style={styles.input}
          value={code}
          placeholder="Enter verification code"
          onChangeText={setCode}
          keyboardType="numeric"
        />
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
        <Button
          title={isSubmitting ? "Verifying..." : "Verify"}
          onPress={handleVerifyCode}
          disabled={isSubmitting}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sign in</Text>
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
        title={isSubmitting ? "Signing in..." : "Sign in"}
        onPress={handleSignIn}
        disabled={isSubmitting}
      />
      <View style={styles.footer}>
        <Text>Don&apos;t have an account? </Text>
        <Link href="/sign-up" style={styles.link}>
          Sign up
        </Link>
      </View>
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
