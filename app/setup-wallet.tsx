import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useWallet } from '@/contexts/WalletContext';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Phone, Shield } from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { apiPost } from '@/utils/api';
import { PinDots, PinKeypad } from '@/components/PinKeypad';

export default function SetupWalletScreen() {
  const { user } = useAuth();
  const { setWallet } = useWallet();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [esewaId, setEsewaId] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'id' | 'pin' | 'confirm'>('id');
  const [loading, setLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  useEffect(() => {
    if (pin.length === 4 && step === 'pin') {
      setTimeout(() => setStep('confirm'), 300);
    }
  }, [pin, step]);

  useEffect(() => {
    if (confirmPin.length === 4 && step === 'confirm') {
      handleCreate();
    }
  }, [confirmPin, step]);

  const handleCreate = async () => {
    if (pin !== confirmPin) {
      Alert.alert('PIN mismatch', 'Your PINs do not match. Please try again.');
      setConfirmPin('');
      setPin('');
      setStep('pin');
      return;
    }
    if (!esewaId.trim()) {
      Alert.alert('eSewa ID required', 'Please enter your phone number as eSewa ID');
      setStep('id');
      return;
    }
    console.log('[SetupWallet] Creating wallet with eSewa ID:', esewaId);
    setLoading(true);
    try {
      const wallet = await apiPost('/api/wallet', { esewa_id: esewaId.trim(), pin });
      console.log('[SetupWallet] Wallet created:', wallet);
      setWallet(wallet);
      router.replace('/(tabs)/(home)');
    } catch (err: any) {
      console.log('[SetupWallet] Error:', err.message);
      Alert.alert('Setup failed', err.message || 'Could not create wallet. Please try again.');
      setConfirmPin('');
      setPin('');
      setStep('id');
    } finally {
      setLoading(false);
    }
  };

  const stepTitles = {
    id: 'Enter your eSewa ID',
    pin: 'Set your 4-digit PIN',
    confirm: 'Confirm your PIN',
  };
  const stepSubtitles = {
    id: 'Use your phone number as your eSewa ID',
    pin: 'This PIN secures your transactions',
    confirm: 'Re-enter your PIN to confirm',
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32, paddingHorizontal: 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
          {/* Header */}
          <View style={{ alignItems: 'center', marginBottom: 40 }}>
            <View style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: COLORS.primaryMuted,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}>
              <Text style={{ fontSize: 36, fontWeight: '800', color: COLORS.primary, fontFamily: 'Nunito_800ExtraBold' }}>e</Text>
            </View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold', letterSpacing: -0.3, textAlign: 'center' }}>
              Set up your eSewa wallet
            </Text>
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginTop: 8, textAlign: 'center' }}>
              Welcome, {user?.name || 'there'}! Let's get you started.
            </Text>
          </View>

          {/* Step indicator */}
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 32 }}>
            {(['id', 'pin', 'confirm'] as const).map((s, i) => (
              <View key={s} style={{
                width: step === s ? 24 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: step === s ? COLORS.primary : (
                  ['id', 'pin', 'confirm'].indexOf(step) > i ? COLORS.primary : COLORS.border
                ),
              }} />
            ))}
          </View>

          {/* Step content */}
          <View style={{
            backgroundColor: COLORS.surface,
            borderRadius: 20,
            padding: 24,
            boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
            borderWidth: 1,
            borderColor: COLORS.border,
          }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold', textAlign: 'center', marginBottom: 4 }}>
              {stepTitles[step]}
            </Text>
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', textAlign: 'center', marginBottom: 24 }}>
              {stepSubtitles[step]}
            </Text>

            {step === 'id' && (
              <>
                <View style={{ marginBottom: 24 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
                    Phone Number / eSewa ID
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
                    <Phone size={18} color={COLORS.textTertiary} />
                    <TextInput
                      value={esewaId}
                      onChangeText={setEsewaId}
                      placeholder="98XXXXXXXX"
                      placeholderTextColor={COLORS.textTertiary}
                      style={{ flex: 1, marginLeft: 10, fontSize: 16, color: COLORS.text, fontFamily: 'Nunito_400Regular' }}
                      keyboardType="phone-pad"
                      autoFocus
                      returnKeyType="done"
                      onSubmitEditing={() => {
                        if (esewaId.trim()) setStep('pin');
                      }}
                    />
                  </View>
                </View>
                <AnimatedPressable
                  onPress={() => {
                    if (!esewaId.trim()) {
                      Alert.alert('Required', 'Please enter your phone number');
                      return;
                    }
                    console.log('[SetupWallet] eSewa ID entered:', esewaId);
                    setStep('pin');
                  }}
                  style={{
                    backgroundColor: COLORS.primary,
                    borderRadius: 14,
                    height: 52,
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(96,187,70,0.3)',
                  }}
                >
                  <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
                    Continue
                  </Text>
                </AnimatedPressable>
              </>
            )}

            {(step === 'pin' || step === 'confirm') && (
              <>
                <View style={{ alignItems: 'center', marginBottom: 8 }}>
                  <Shield size={28} color={COLORS.primary} />
                </View>
                <PinDots pin={step === 'pin' ? pin : confirmPin} />
                {loading ? (
                  <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 20 }} />
                ) : (
                  <PinKeypad
                    pin={step === 'pin' ? pin : confirmPin}
                    onPinChange={step === 'pin' ? setPin : setConfirmPin}
                  />
                )}
                {step === 'confirm' && (
                  <AnimatedPressable
                    onPress={() => { setStep('pin'); setPin(''); setConfirmPin(''); }}
                    style={{ alignItems: 'center', marginTop: 16 }}
                  >
                    <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold' }}>
                      Back to set PIN
                    </Text>
                  </AnimatedPressable>
                )}
              </>
            )}
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
