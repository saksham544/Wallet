import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCircle, CreditCard, Building2 } from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { apiPost } from '@/utils/api';
import { formatNPR } from '@/utils/format';
import { PinDots, PinKeypad } from '@/components/PinKeypad';
import * as Haptics from 'expo-haptics';
import { useWallet } from '@/contexts/WalletContext';

const PRESET_AMOUNTS = [500, 1000, 2000, 5000];
const PAYMENT_METHODS = [
  { id: 'bank', label: 'Bank Transfer', icon: Building2, desc: 'Transfer from your bank account' },
  { id: 'card', label: 'Debit Card', icon: CreditCard, desc: 'Pay with your debit card' },
];

type Step = 'form' | 'pin' | 'success';

export default function LoadMoneyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { fetchWallet } = useWallet();

  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bank');
  const [pin, setPin] = useState('');
  const [step, setStep] = useState<Step>('form');
  const [loading, setLoading] = useState(false);

  const successAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (step === 'success') {
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.spring(successAnim, { toValue: 1, useNativeDriver: true, speed: 8, bounciness: 12 }).start();
      fetchWallet();
    }
  }, [step]);

  useEffect(() => {
    if (pin.length === 4 && step === 'pin') {
      handleLoad();
    }
  }, [pin, step]);

  const handleLoad = async () => {
    if (!amount || !pin) return;
    console.log('[LoadMoney] Loading money, amount:', amount, 'method:', paymentMethod);
    setLoading(true);
    try {
      await apiPost('/api/wallet/load', { amount: Number(amount), pin });
      console.log('[LoadMoney] Load successful');
      setStep('success');
    } catch (err: any) {
      console.log('[LoadMoney] Error:', err.message);
      Alert.alert('Load failed', err.message || 'Could not load money. Please try again.');
      setPin('');
      setStep('form');
    } finally {
      setLoading(false);
    }
  };

  const amountDisplay = formatNPR(Number(amount) || 0);

  if (step === 'success') {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Animated.View style={{ alignItems: 'center', transform: [{ scale: successAnim }] }}>
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(72,187,120,0.12)', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
            <CheckCircle size={52} color={COLORS.success} />
          </View>
          <Text style={{ fontSize: 28, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold', marginBottom: 8, letterSpacing: -0.3 }}>
            Wallet Loaded!
          </Text>
          <Text style={{ fontSize: 36, fontWeight: '800', color: COLORS.success, fontFamily: 'Nunito_800ExtraBold', marginBottom: 4 }}>
            {amountDisplay}
          </Text>
          <Text style={{ fontSize: 15, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginBottom: 32 }}>
            added to your eSewa wallet
          </Text>
          <AnimatedPressable
            onPress={() => { console.log('[LoadMoney] Done pressed'); router.back(); }}
            style={{ backgroundColor: COLORS.primary, borderRadius: 14, height: 52, width: 200, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(96,187,70,0.3)' }}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>Done</Text>
          </AnimatedPressable>
        </Animated.View>
      </View>
    );
  }

  if (step === 'pin') {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background }}>
        <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <AnimatedPressable onPress={() => { setStep('form'); setPin(''); }} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border }}>
            <ArrowLeft size={20} color={COLORS.text} />
          </AnimatedPressable>
          <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold' }}>Enter PIN</Text>
        </View>
        <View style={{ flex: 1, paddingHorizontal: 24 }}>
          <View style={{ backgroundColor: COLORS.surface, borderRadius: 16, padding: 20, marginBottom: 24, borderWidth: 1, borderColor: COLORS.border }}>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', textAlign: 'center', marginBottom: 4 }}>
              Loading to your wallet
            </Text>
            <Text style={{ fontSize: 28, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold', textAlign: 'center' }}>
              {amountDisplay}
            </Text>
          </View>
          <PinDots pin={pin} />
          {loading ? (
            <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 20 }} />
          ) : (
            <PinKeypad pin={pin} onPinChange={setPin} />
          )}
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: COLORS.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <AnimatedPressable onPress={() => { console.log('[LoadMoney] Back pressed'); router.back(); }} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border }}>
            <ArrowLeft size={20} color={COLORS.text} />
          </AnimatedPressable>
          <Text style={{ fontSize: 20, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold' }}>Load Money</Text>
        </View>

        <View style={{ paddingHorizontal: 20, gap: 16 }}>
          {/* Amount */}
          <View style={{ backgroundColor: COLORS.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.border }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
              Amount (NPR)
            </Text>
            <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, height: 56, flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 18, color: COLORS.textSecondary, fontFamily: 'Nunito_700Bold', marginRight: 8 }}>रू</Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                placeholderTextColor={COLORS.textTertiary}
                style={{ flex: 1, fontSize: 22, color: COLORS.text, fontFamily: 'Nunito_800ExtraBold' }}
                keyboardType="numeric"
                autoFocus
              />
            </View>
            {/* Preset amounts */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {PRESET_AMOUNTS.map((preset) => {
                const isSelected = amount === String(preset);
                return (
                  <AnimatedPressable
                    key={preset}
                    onPress={() => { console.log('[LoadMoney] Preset amount selected:', preset); setAmount(String(preset)); }}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      borderRadius: 10,
                      alignItems: 'center',
                      backgroundColor: isSelected ? COLORS.primaryMuted : COLORS.surfaceSecondary,
                      borderWidth: 1,
                      borderColor: isSelected ? COLORS.primary : COLORS.border,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: isSelected ? COLORS.primary : COLORS.textSecondary, fontFamily: 'Nunito_700Bold' }}>
                      {preset >= 1000 ? `${preset / 1000}k` : preset}
                    </Text>
                  </AnimatedPressable>
                );
              })}
            </View>
          </View>

          {/* Payment Method */}
          <View style={{ backgroundColor: COLORS.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.border }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 12 }}>
              Payment Method
            </Text>
            <View style={{ gap: 10 }}>
              {PAYMENT_METHODS.map((method) => {
                const isSelected = paymentMethod === method.id;
                const Icon = method.icon;
                return (
                  <AnimatedPressable
                    key={method.id}
                    onPress={() => { console.log('[LoadMoney] Payment method selected:', method.id); setPaymentMethod(method.id); }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 14,
                      padding: 14,
                      borderRadius: 12,
                      backgroundColor: isSelected ? COLORS.primaryMuted : COLORS.surfaceSecondary,
                      borderWidth: 1.5,
                      borderColor: isSelected ? COLORS.primary : 'transparent',
                    }}
                  >
                    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: isSelected ? COLORS.primary : COLORS.surface, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={20} color={isSelected ? COLORS.white : COLORS.textSecondary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.text, fontFamily: 'Nunito_600SemiBold' }}>{method.label}</Text>
                      <Text style={{ fontSize: 12, color: COLORS.textTertiary, fontFamily: 'Nunito_400Regular' }}>{method.desc}</Text>
                    </View>
                    <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: isSelected ? COLORS.primary : COLORS.border, alignItems: 'center', justifyContent: 'center' }}>
                      {isSelected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary }} />}
                    </View>
                  </AnimatedPressable>
                );
              })}
            </View>
          </View>

          <AnimatedPressable
            onPress={() => {
              if (!amount || Number(amount) <= 0) { Alert.alert('Invalid amount', 'Please enter a valid amount'); return; }
              console.log('[LoadMoney] Proceeding to PIN');
              setStep('pin');
            }}
            disabled={!amount}
            style={{
              backgroundColor: COLORS.primary,
              borderRadius: 14,
              height: 56,
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(96,187,70,0.3)',
              opacity: !amount ? 0.5 : 1,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
              Load {amount ? amountDisplay : 'Money'}
            </Text>
          </AnimatedPressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
