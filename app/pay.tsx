import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCircle, Smartphone, Zap, Wifi, Ticket, ShoppingBag } from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { apiPost } from '@/utils/api';
import { formatNPR } from '@/utils/format';
import { PinDots, PinKeypad } from '@/components/PinKeypad';
import * as Haptics from 'expo-haptics';

interface ServiceCategory {
  id: string;
  label: string;
  icon: any;
  color: string;
  bg: string;
  type: string;
  placeholder: string;
}

const SERVICES: ServiceCategory[] = [
  { id: 'mobile', label: 'Mobile Recharge', icon: Smartphone, color: '#F97316', bg: 'rgba(249,115,22,0.1)', type: 'mobile_recharge', placeholder: 'Phone number' },
  { id: 'electricity', label: 'Electricity', icon: Zap, color: '#EAB308', bg: 'rgba(234,179,8,0.1)', type: 'electricity', placeholder: 'Consumer ID' },
  { id: 'internet', label: 'Internet', icon: Wifi, color: '#14B8A6', bg: 'rgba(20,184,166,0.1)', type: 'internet', placeholder: 'Account number' },
  { id: 'ticket', label: 'Ticket Booking', icon: Ticket, color: '#EC4899', bg: 'rgba(236,72,153,0.1)', type: 'ticket', placeholder: 'Booking reference' },
  { id: 'shopping', label: 'Online Shopping', icon: ShoppingBag, color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)', type: 'payment', placeholder: 'Merchant ID' },
];

type Step = 'categories' | 'form' | 'pin' | 'success';

export default function PayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [selectedService, setSelectedService] = useState<ServiceCategory | null>(null);
  const [merchantId, setMerchantId] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [step, setStep] = useState<Step>('categories');
  const [loading, setLoading] = useState(false);

  const successAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (step === 'success') {
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.spring(successAnim, { toValue: 1, useNativeDriver: true, speed: 8, bounciness: 12 }).start();
    }
  }, [step]);

  useEffect(() => {
    if (pin.length === 4 && step === 'pin') {
      handlePay();
    }
  }, [pin, step]);

  const handlePay = async () => {
    if (!selectedService || !merchantId || !amount || !pin) return;
    console.log('[Pay] Paying for service:', selectedService.type, 'merchant:', merchantId, 'amount:', amount);
    setLoading(true);
    try {
      await apiPost('/api/wallet/pay', {
        receiver_esewa_id: merchantId,
        amount: Number(amount),
        pin,
        type: selectedService.type,
        description: `${selectedService.label} - ${merchantId}`,
      });
      console.log('[Pay] Payment successful');
      setStep('success');
    } catch (err: any) {
      console.log('[Pay] Error:', err.message);
      Alert.alert('Payment failed', err.message || 'Could not complete payment');
      setPin('');
      setStep('form');
    } finally {
      setLoading(false);
    }
  };

  const amountDisplay = formatNPR(Number(amount) || 0);

  if (step === 'success') {
    const ServiceIcon = selectedService?.icon || ShoppingBag;
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Animated.View style={{ alignItems: 'center', transform: [{ scale: successAnim }] }}>
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(72,187,120,0.12)', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
            <CheckCircle size={52} color={COLORS.success} />
          </View>
          <Text style={{ fontSize: 28, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold', marginBottom: 8, letterSpacing: -0.3 }}>
            Payment Successful!
          </Text>
          <Text style={{ fontSize: 36, fontWeight: '800', color: COLORS.success, fontFamily: 'Nunito_800ExtraBold', marginBottom: 4 }}>
            {amountDisplay}
          </Text>
          <Text style={{ fontSize: 15, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginBottom: 32 }}>
            {selectedService?.label} payment completed
          </Text>
          <AnimatedPressable
            onPress={() => { console.log('[Pay] Done pressed'); router.back(); }}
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
              {selectedService?.label}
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

  if (step === 'form' && selectedService) {
    const ServiceIcon = selectedService.icon;
    return (
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: COLORS.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <AnimatedPressable onPress={() => { setStep('categories'); setMerchantId(''); setAmount(''); }} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border }}>
              <ArrowLeft size={20} color={COLORS.text} />
            </AnimatedPressable>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: selectedService.bg, alignItems: 'center', justifyContent: 'center' }}>
              <ServiceIcon size={18} color={selectedService.color} />
            </View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold' }}>{selectedService.label}</Text>
          </View>

          <View style={{ paddingHorizontal: 20, gap: 16 }}>
            <View style={{ backgroundColor: COLORS.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.border }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
                {selectedService.placeholder}
              </Text>
              <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, height: 52, flexDirection: 'row', alignItems: 'center' }}>
                <TextInput
                  value={merchantId}
                  onChangeText={setMerchantId}
                  placeholder={selectedService.placeholder}
                  placeholderTextColor={COLORS.textTertiary}
                  style={{ flex: 1, fontSize: 15, color: COLORS.text, fontFamily: 'Nunito_400Regular' }}
                  autoFocus
                  keyboardType={selectedService.id === 'mobile' ? 'phone-pad' : 'default'}
                />
              </View>
            </View>

            <View style={{ backgroundColor: COLORS.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.border }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
                Amount (NPR)
              </Text>
              <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, height: 56, flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 18, color: COLORS.textSecondary, fontFamily: 'Nunito_700Bold', marginRight: 8 }}>रू</Text>
                <TextInput
                  value={amount}
                  onChangeText={setAmount}
                  placeholder="0.00"
                  placeholderTextColor={COLORS.textTertiary}
                  style={{ flex: 1, fontSize: 22, color: COLORS.text, fontFamily: 'Nunito_800ExtraBold' }}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <AnimatedPressable
              onPress={() => {
                if (!merchantId.trim()) { Alert.alert('Required', `Please enter ${selectedService.placeholder}`); return; }
                if (!amount || Number(amount) <= 0) { Alert.alert('Invalid amount', 'Please enter a valid amount'); return; }
                console.log('[Pay] Proceeding to PIN for service:', selectedService.type);
                setStep('pin');
              }}
              style={{ backgroundColor: selectedService.color, borderRadius: 14, height: 56, alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 12px ${selectedService.bg}` }}
            >
              <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
                Pay {amount ? amountDisplay : ''}
              </Text>
            </AnimatedPressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <AnimatedPressable onPress={() => { console.log('[Pay] Back pressed'); router.back(); }} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border }}>
          <ArrowLeft size={20} color={COLORS.text} />
        </AnimatedPressable>
        <Text style={{ fontSize: 20, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold' }}>Pay</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginBottom: 20 }}>
          Select a service to pay for
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {SERVICES.map((service) => {
            const ServiceIcon = service.icon;
            return (
              <AnimatedPressable
                key={service.id}
                onPress={() => {
                  console.log('[Pay] Service selected:', service.id);
                  setSelectedService(service);
                  setStep('form');
                }}
                style={{
                  width: '47%',
                  backgroundColor: COLORS.surface,
                  borderRadius: 16,
                  padding: 20,
                  alignItems: 'center',
                  gap: 12,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                }}
              >
                <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: service.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <ServiceIcon size={24} color={service.color} />
                </View>
                <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.text, fontFamily: 'Nunito_600SemiBold', textAlign: 'center' }}>
                  {service.label}
                </Text>
              </AnimatedPressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
