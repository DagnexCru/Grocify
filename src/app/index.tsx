import { useAuth, useSignUp } from '@clerk/expo'
import { useState } from 'react'
import { Button, StyleSheet, Text, TextInput, View } from 'react-native'

const getErrorMessage = (err: unknown): string => {
  if (err && typeof err === 'object') {
    if ('errors' in err && Array.isArray(err.errors) && err.errors.length > 0) {
      const first = err.errors[0] as { longMessage?: string; message?: string }
      return first.longMessage || first.message || 'Something went wrong.'
    }
    if ('longMessage' in err && typeof err.longMessage === 'string') {
      return err.longMessage
    }
    if ('message' in err && typeof err.message === 'string') {
      return err.message
    }
  }
  return 'Something went wrong. Please try again.'
}

export default function MainScreen() {
  const { isLoaded, isSignedIn } = useAuth()
  const { signUp } = useSignUp()

  const [emailAddress, setEmailAddress] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const handleSignUp = async () => {
    if (isSubmitting) return
    setErrorMessage('')
    setIsSubmitting(true)

    try {
      const { error } = await signUp.password({
        emailAddress: emailAddress.trim(),
        password,
      })
      if (error) {
        console.error('SIGNUP ERROR:', JSON.stringify(error, null, 2))
        setErrorMessage(getErrorMessage(error))
        return
      }

      const { error: sendError } = await signUp.verifications.sendEmailCode()
      if (sendError) {
        console.error('SEND ERROR:', JSON.stringify(sendError, null, 2))
        setErrorMessage(getErrorMessage(sendError))
        return
      }

      setIsVerifying(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVerify = async () => {
    if (isSubmitting) return
    setErrorMessage('')
    setIsSubmitting(true)

    try {
      const { error } = await signUp.verifications.verifyEmailCode({
        code: code.trim(),
      })
      if (error) {
        console.error('VERIFY ERROR:', JSON.stringify(error, null, 2))
        setErrorMessage(getErrorMessage(error))
        return
      }

      const { error: finalizeError } = await signUp.finalize()
      if (finalizeError) {
        console.error(
          'FINALIZE ERROR:',
          getErrorMessage(finalizeError),
          'status:',
          signUp.status,
          'missingFields:',
          signUp.missingFields
        )
        setErrorMessage(getErrorMessage(finalizeError))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isLoaded) {
    return null
  }

  if (isSignedIn) {
    return (
      <View style={styles.container}>
        <Text>You're signed in</Text>
      </View>
    )
  }

  if (isVerifying) {
    return (
      <View style={styles.container}>
        <TextInput
          style={styles.input}
          value={code}
          placeholder="Enter your verification code"
          onChangeText={setCode}
          keyboardType="numeric"
        />
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
        <Button
          title={isSubmitting ? 'Verifying...' : 'Verify'}
          onPress={handleVerify}
          disabled={isSubmitting}
        />
      </View>
    )
  }

  return (
    <View style={styles.container}>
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
        title={isSubmitting ? 'Signing up...' : 'Sign up'}
        onPress={handleSignUp}
        disabled={isSubmitting}
      />
      {/* Required for sign-up flows on Expo web if your application uses legacy bot sign-up protection.
      Clerk skips the browser CAPTCHA on iOS and Android.
      See https://clerk.com/docs/guides/secure/legacy-bot-protection */}
      <View nativeID="clerk-captcha" />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 12,
    justifyContent: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  error: {
    color: '#dc2626',
    fontSize: 14,
  },
})