
import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Logo from '../../assets/logo4.png';
import { loginUser } from '../../api';
import { useAuth } from '../navigation/AuthContext';

const C = {
  navy: '#183A32',
  green: '#19A875',
  darkGreen: '#12865D',
  background: '#F5F8F7',
  muted: '#84958E',
  white: '#FFFFFF',
  border: '#E4EBE8',
};

export default function LoginScreen() {
  const { signIn } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const submit = async () => {
    if (!username.trim() || !password) {
      return setError('Please enter your username and password.');
    }

    setBusy(true);
    setError('');

    try {
      await loginUser(username.trim(), password);
      signIn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Background Decoration */}
        <View style={styles.backgroundCircleOne} />
        <View style={styles.backgroundCircleTwo} />

        {/* Logo and Branding */}
        <View style={styles.brandSection}>
          <View style={styles.logoOuter}>
            <Image
              source={Logo}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <View style={styles.brandRow}>
            <Text style={styles.brandMunafa}>
              Munafa
            </Text>

            <Text style={styles.brandApp}>
              App
            </Text>
          </View>

          <Text style={styles.tagline}>
            Smart Business. Better Growth.
          </Text>
        </View>

        {/* Login Form */}
        <View style={styles.card}>
          <View style={styles.cardHeading}>
            <View style={styles.welcomeMark} />

            <Text style={styles.welcome}>
              Welcome Back
            </Text>

            <Text style={styles.description}>
              Sign in to continue to your dashboard
            </Text>
          </View>

          {/* Username */}
          <Text style={styles.fieldLabel}>
            USERNAME
          </Text>

          <View style={styles.inputBox}>
            <View style={styles.inputIcon}>
              <Ionicons
                name="person-outline"
                size={19}
                color={C.green}
              />
            </View>

            <TextInput
              style={styles.input}
              placeholder="Enter your username"
              placeholderTextColor="#9AA8A5"
              autoCapitalize="none"
              autoCorrect={false}
              value={username}
              onChangeText={setUsername}
              editable={!busy}
              returnKeyType="next"
            />
          </View>

          {/* Password */}
          <Text style={styles.fieldLabel}>
            PASSWORD
          </Text>

          <View style={styles.inputBox}>
            <View style={styles.inputIcon}>
              <Ionicons
                name="lock-closed-outline"
                size={19}
                color={C.green}
              />
            </View>

            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#9AA8A5"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              editable={!busy}
              onSubmitEditing={submit}
              returnKeyType="go"
            />

            <Pressable
              onPress={() => setShowPassword(!showPassword)}
              hitSlop={10}
              style={styles.eyeButton}
            >
              <Ionicons
                name={
                  showPassword
                    ? 'eye-off-outline'
                    : 'eye-outline'
                }
                size={21}
                color={C.muted}
              />
            </Pressable>
          </View>

          {/* Error Message */}
          {!!error && (
            <View style={styles.errorBox}>
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color="#DC3545"
              />

              <Text style={styles.error}>
                {error}
              </Text>
            </View>
          )}

          {/* Sign In */}
          <Pressable
            onPress={submit}
            disabled={busy}
            style={({ pressed }) => [
              styles.loginButton,
              pressed && styles.loginPressed,
              busy && styles.loginDisabled,
            ]}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.loginText}>
                  Sign In
                </Text>

                <Ionicons
                  name="log-in-outline"
                  size={21}
                  color="#FFFFFF"
                />
              </>
            )}
          </Pressable>

          {/* Security Note */}
          <View style={styles.secureRow}>
            <Ionicons
              name="shield-checkmark"
              size={16}
              color={C.green}
            />

            <Text style={styles.secureText}>
              Secure administrator access
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>
          POWERED BY MUNAFAAPP
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },

  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 23,
    paddingVertical: 30,
    overflow: 'hidden',
  },

  backgroundCircleOne: {
    position: 'absolute',
    width: 270,
    height: 270,
    borderRadius: 135,
    backgroundColor: '#E1F1E9',
    top: -135,
    right: -105,
  },

  backgroundCircleTwo: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: '#EAF3EE',
    bottom: -90,
    left: -95,
  },

  brandSection: {
    alignItems: 'center',
    marginBottom: 27,
  },

  logoOuter: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
    borderWidth: 2,
    borderColor: '#DCEFE6',
    overflow: 'hidden',
    shadowColor: '#12865D',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },

  logo: {
    width: 90,
    height: 90,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  brandMunafa: {
    fontSize: 30,
    fontWeight: '900',
    color: '#183A32',
    letterSpacing: -0.8,
  },

  brandApp: {
    fontSize: 30,
    fontWeight: '900',
    color: '#19A875',
    letterSpacing: -0.8,
  },

  tagline: {
    color: '#84958E',
    fontSize: 12,
    marginTop: 6,
    letterSpacing: 0.4,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 23,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E6EEEA',
    shadowColor: '#263E35',
    shadowOpacity: 0.075,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },

  cardHeading: {
    marginBottom: 24,
  },

  welcomeMark: {
    width: 34,
    height: 5,
    borderRadius: 5,
    backgroundColor: C.green,
    marginBottom: 14,
  },

  welcome: {
    fontSize: 25,
    fontWeight: '900',
    color: C.navy,
    letterSpacing: -0.5,
  },

  description: {
    fontSize: 12,
    color: C.muted,
    marginTop: 7,
  },

  fieldLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: '#61736D',
    letterSpacing: 1.3,
    marginBottom: 9,
    marginTop: 8,
  },

  inputBox: {
    height: 55,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#F8FBF9',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginBottom: 16,
    gap: 10,
  },

  inputIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#E5F5ED',
    alignItems: 'center',
    justifyContent: 'center',
  },

  input: {
    flex: 1,
    color: C.navy,
    fontSize: 13,
    paddingVertical: 0,
  },

  eyeButton: {
    padding: 5,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF0F0',
    borderRadius: 11,
    padding: 11,
    marginBottom: 14,
  },

  error: {
    color: '#DC3545',
    fontSize: 12,
    flex: 1,
  },

  loginButton: {
    height: 55,
    borderRadius: 14,
    backgroundColor: C.green,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginTop: 5,
    shadowColor: C.green,
    shadowOpacity: 0.20,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },

  loginPressed: {
    backgroundColor: C.darkGreen,
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },

  loginDisabled: {
    opacity: 0.65,
  },

  loginText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
    letterSpacing: 0.3,
  },

  secureRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginTop: 20,
  },

  secureText: {
    fontSize: 11,
    color: '#84958E',
    fontWeight: '600',
  },

  footer: {
    textAlign: 'center',
    color: '#A6B3AD',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginTop: 27,
  },
});
