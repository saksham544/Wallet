import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eye, EyeOff, Mail, Lock, User } from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';

export default function AuthScreen() {
  const { user, loading, signInWithEmail, signUpWithEmail, signInWithApple, signInWithGoogle } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'apple' | 'google' | null>(null);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (!loading && user) {
      console.log('[Auth] User authenticated, navigating to tabs');
      router.replace('/(tabs)/(home)');
    }
  }, [user, loading]);

  const validateEmail = (val: string) => {
    if (!val) return 'Email is required';
    if (!/\S+@\S+\.\S+/.test(val)) return 'Enter a valid email address';
    return '';
  };

  const validatePassword = (val: string) => {
    if (!val) return 'Password is required';
    if (val.length < 6) return 'Password must be at least 6 characters';
    return '';
  };

  const handleSubmit = async () => {
    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    setEmailError(eErr);
    setPasswordError(pErr);
    if (eErr || pErr) return;

    console.log(`[Auth] ${mode === 'signin' ? 'Sign in' : 'Sign up'} button pressed`, { email });
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        if (!name.trim()) {
          Alert.alert('Name required', 'Please enter your full name');
          setSubmitting(false);
          return;
        }
        await signUpWithEmail(email, password, name);
      }
    } catch (err: any) {
      console.log('[Auth] Auth error:', err.message);
      Alert.alert('Authentication failed', err.message || 'Please check your credentials and try again');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApple = async () => {
    console.log('[Auth] Sign in with Apple pressed');
    setSocialLoading('apple');
    try {
      await signInWithApple();
    } catch (err: any) {
      if (!err.message?.includes('cancel')) {
        Alert.alert('Apple sign in failed', err.message || 'Please try again');
      }
    } finally {
      setSocialLoading(null);
    }
  };

  const handleGoogle = async () => {
    console.log('[Auth] Sign in with Google pressed');
    setSocialLoading('google');
    try {
      await signInWithGoogle();
    } catch (err: any) {
      Alert.alert('Google sign in failed', err.message || 'Please try again');
    } finally {
      setSocialLoading(null);
    }
  };

  const logoScale = useRef(new Animated.Value(0.8)).current;
  useEffect(() => {
    Animated.spring(logoScale, { toValue: 1, useNativeDriver: true, speed: 8, bounciness: 10 }).start();
  }, []);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 32, paddingHorizontal: 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {/* Logo */}
          <View style={{ alignItems: 'center', marginBottom: 36 }}>
            <Animated.View style={{ transform: [{ scale: logoScale }] }}>
              <View style={{
                width: 88,
                height: 88,
                borderRadius: 44,
                backgroundColor: COLORS.primary,
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 24px rgba(96,187,70,0.35)',
                marginBottom: 16,
              }}>
                <Text style={{ fontSize: 44, fontWeight: '800', color: COLORS.white, fontFamily: 'Nunito_800ExtraBold', lineHeight: 52 }}>
                  e
                </Text>
              </View>
            </Animated.View>
            <Text style={{ fontSize: 28, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold', letterSpacing: -0.5 }}>
              eSewa
            </Text>
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginTop: 4 }}>
              Nepal's #1 Digital Wallet
            </Text>
          </View>

          {/* Card */}
          <View style={{
            backgroundColor: COLORS.surface,
            borderRadius: 20,
            padding: 24,
            boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
            borderWidth: 1,
            borderColor: COLORS.border,
          }}>
            {/* Mode Toggle */}
            <View style={{
              flexDirection: 'row',
              backgroundColor: COLORS.surfaceSecondary,
              borderRadius: 12,
              padding: 4,
              marginBottom: 24,
            }}>
              {(['signin', 'signup'] as const).map((m) => {
                const isActive = mode === m;
                const label = m === 'signin' ? 'Sign In' : 'Sign Up';
                return (
                  <AnimatedPressable
                    key={m}
                    onPress={() => { setMode(m); setEmailError(''); setPasswordError(''); }}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      borderRadius: 10,
                      alignItems: 'center',
                      backgroundColor: isActive ? COLORS.primary : 'transparent',
                    }}
                  >
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '700',
                      fontFamily: 'Nunito_700Bold',
                      color: isActive ? COLORS.white : COLORS.textSecondary,
                    }}>
                      {label}
                    </Text>
                  </AnimatedPressable>
                );
              })}
            </View>

            {/* Name field (signup only) */}
            {mode === 'signup' && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
                  Full Name
                </Text>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: COLORS.surfaceSecondary,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  paddingHorizontal: 14,
                  height: 52,
                }}>
                  <User size={18} color={COLORS.textTertiary} />
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Your full name"
                    placeholderTextColor={COLORS.textTertiary}
                    style={{ flex: 1, marginLeft: 10, fontSize: 15, color: COLORS.text, fontFamily: 'Nunito_400Regular' }}
                    autoCapitalize="words"
                    returnKeyType="next"
                  />
                </View>
              </View>
            )}

            {/* Email */}
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
                Email Address
              </Text>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: COLORS.surfaceSecondary,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: emailError ? COLORS.danger : COLORS.border,
                paddingHorizontal: 14,
                height: 52,
              }}>
                <Mail size={18} color={COLORS.textTertiary} />
                <TextInput
                  value={email}
                  onChangeText={(v) => { setEmail(v); if (emailError) setEmailError(validateEmail(v)); }}
                  onBlur={() => setEmailError(validateEmail(email))}
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.textTertiary}
                  style={{ flex: 1, marginLeft: 10, fontSize: 15, color: COLORS.text, fontFamily: 'Nunito_400Regular' }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                />
              </View>
              {!!emailError && (
                <Text style={{ fontSize: 12, color: COLORS.danger, fontFamily: 'Nunito_400Regular', marginTop: 4 }}>
                  {emailError}
                </Text>
              )}
            </View>

            {/* Password */}
            <View style={{ marginBottom: 24 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
                Password
              </Text>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: COLORS.surfaceSecondary,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: passwordError ? COLORS.danger : COLORS.border,
                paddingHorizontal: 14,
                height: 52,
              }}>
                <Lock size={18} color={COLORS.textTertiary} />
                <TextInput
                  value={password}
                  onChangeText={(v) => { setPassword(v); if (passwordError) setPasswordError(validatePassword(v)); }}
                  onBlur={() => setPasswordError(validatePassword(password))}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textTertiary}
                  style={{ flex: 1, marginLeft: 10, fontSize: 15, color: COLORS.text, fontFamily: 'Nunito_400Regular' }}
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                />
                <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                  {showPassword ? <EyeOff size={18} color={COLORS.textTertiary} /> : <Eye size={18} color={COLORS.textTertiary} />}
                </Pressable>
              </View>
              {!!passwordError && (
                <Text style={{ fontSize: 12, color: COLORS.danger, fontFamily: 'Nunito_400Regular', marginTop: 4 }}>
                  {passwordError}
                </Text>
              )}
            </View>

            {/* Submit Button */}
            <AnimatedPressable
              onPress={handleSubmit}
              disabled={submitting}
              style={{
                backgroundColor: COLORS.primary,
                borderRadius: 14,
                height: 52,
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(96,187,70,0.3)',
              }}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
                  {mode === 'signin' ? 'Sign In' : 'Create Account'}
                </Text>
              )}
            </AnimatedPressable>

            {/* Divider */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 20 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.divider }} />
              <Text style={{ marginHorizontal: 12, fontSize: 13, color: COLORS.textTertiary, fontFamily: 'Nunito_400Regular' }}>
                or continue with
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.divider }} />
            </View>

            {/* Apple */}
            <AnimatedPressable
              onPress={handleApple}
              disabled={!!socialLoading}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: COLORS.text,
                borderRadius: 14,
                height: 52,
                marginBottom: 12,
                gap: 10,
              }}
            >
              {socialLoading === 'apple' ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Text style={{ fontSize: 20, color: COLORS.white, lineHeight: 24 }}></Text>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.white, fontFamily: 'Nunito_600SemiBold' }}>
                    Sign in with Apple
                  </Text>
                </>
              )}
            </AnimatedPressable>

            {/* Google */}
            <AnimatedPressable
              onPress={handleGoogle}
              disabled={!!socialLoading}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: COLORS.surface,
                borderRadius: 14,
                height: 52,
                borderWidth: 1,
                borderColor: COLORS.border,
                gap: 10,
              }}
            >
              {socialLoading === 'google' ? (
                <ActivityIndicator color={COLORS.primary} />
              ) : (
                <>
                  <Text style={{ fontSize: 18, lineHeight: 22 }}>🇬</Text>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, fontFamily: 'Nunito_600SemiBold' }}>
                    Sign in with Google
                  </Text>
                </>
              )}
            </AnimatedPressable>
          </View>

          {/* Terms */}
          <Text style={{ textAlign: 'center', fontSize: 12, color: COLORS.textTertiary, fontFamily: 'Nunito_400Regular', marginTop: 20, lineHeight: 18 }}>
            By continuing, you agree to eSewa's{'\n'}
            <Text style={{ color: COLORS.primary }}>Terms of Service</Text> and <Text style={{ color: COLORS.primary }}>Privacy Policy</Text>
          </Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
