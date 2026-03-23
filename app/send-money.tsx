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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Search, CheckCircle, Send } from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { apiGet, apiPost } from '@/utils/api';
import { formatNPR, getInitials } from '@/utils/format';
import { PinDots, PinKeypad } from '@/components/PinKeypad';
import * as Haptics from 'expo-haptics';

interface LookupUser {
  name: string;
  esewa_id: string;
}

type Step = 'form' | 'pin' | 'success';

export default function SendMoneyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ esewa_id?: string; name?: string }>();

  const [esewaId, setEsewaId] = useState(params.esewa_id || '');
  const [lookupUser, setLookupUser] = useState<LookupUser | null>(params.name ? { name: params.name, esewa_id: params.esewa_id || '' } : null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [pin, setPin] = useState('');
  const [step, setStep] = useState<Step>('form');
  const [sending, setSending] = useState(false);
  const [referenceId, setReferenceId] = useState('');

  const successAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (step === 'success') {
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.spring(successAnim, { toValue: 1, useNativeDriver: true, speed: 8, bounciness: 12 }).start();
    }
  }, [step]);

  useEffect(() => {
    if (pin.length === 4 && step === 'pin') {
      handleSend();
    }
  }, [pin, step]);

  const handleLookup = async () => {
    if (!esewaId.trim()) return;
    console.log('[SendMoney] Looking up eSewa ID:', esewaId);
    setLookupLoading(true);
    setLookupUser(null);
    try {
      const user = await apiGet<LookupUser>(`/api/users/lookup?esewa_id=${encodeURIComponent(esewaId.trim())}`);
      setLookupUser(user);
      console.log('[SendMoney] Found user:', user.name);
    } catch (err: any) {
      console.log('[SendMoney] Lookup error:', err.message);
      Alert.alert('User not found', 'No eSewa account found with this ID');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSend = async () => {
    if (!lookupUser || !amount || !pin) return;
    console.log('[SendMoney] Sending money to:', lookupUser.esewa_id, 'amount:', amount);
    setSending(true);
    try {
      const result = await apiPost<{ reference_id: string }>('/api/wallet/send', {
        receiver_esewa_id: lookupUser.esewa_id,
        amount: Number(amount),
        pin,
        description: description || `Transfer to ${lookupUser.name}`,
      });
      console.log('[SendMoney] Success, ref:', result.reference_id);
      setReferenceId(result.reference_id || 'TXN-' + Date.now());
      setStep('success');
    } catch (err: any) {
      console.log('[SendMoney] Send error:', err.message);
      Alert.alert('Transfer failed', err.message || 'Could not complete transfer');
      setPin('');
      setStep('form');
    } finally {
      setSending(false);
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
            Money Sent!
          </Text>
          <Text style={{ fontSize: 36, fontWeight: '800', color: COLORS.success, fontFamily: 'Nunito_800ExtraBold', marginBottom: 4 }}>
            {amountDisplay}
          </Text>
          <Text style={{ fontSize: 16, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginBottom: 8 }}>
            sent to {lookupUser?.name}
          </Text>
          <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8, marginBottom: 32 }}>
            <Text style={{ fontSize: 12, color: COLORS.textTertiary, fontFamily: 'Nunito_400Regular' }}>
              Ref: {referenceId}
            </Text>
          </View>
          <AnimatedPressable
            onPress={() => { console.log('[SendMoney] Done pressed'); router.back(); }}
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
              Sending to {lookupUser?.name}
            </Text>
            <Text style={{ fontSize: 28, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold', textAlign: 'center' }}>
              {amountDisplay}
            </Text>
          </View>

          <PinDots pin={pin} />
          {sending ? (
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
        {/* Header */}
        <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <AnimatedPressable onPress={() => { console.log('[SendMoney] Back pressed'); router.back(); }} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border }}>
            <ArrowLeft size={20} color={COLORS.text} />
          </AnimatedPressable>
          <Text style={{ fontSize: 20, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold' }}>Send Money</Text>
        </View>

        <View style={{ paddingHorizontal: 20, gap: 16 }}>
          {/* eSewa ID lookup */}
          <View style={{ backgroundColor: COLORS.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.border }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
              eSewa ID or Phone Number
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1, backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, height: 52, flexDirection: 'row', alignItems: 'center' }}>
                <TextInput
                  value={esewaId}
                  onChangeText={setEsewaId}
                  placeholder="98XXXXXXXX"
                  placeholderTextColor={COLORS.textTertiary}
                  style={{ flex: 1, fontSize: 15, color: COLORS.text, fontFamily: 'Nunito_400Regular' }}
                  keyboardType="phone-pad"
                  returnKeyType="search"
                  onSubmitEditing={handleLookup}
                />
              </View>
              <AnimatedPressable
                onPress={handleLookup}
                disabled={lookupLoading}
                style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' }}
              >
                {lookupLoading ? <ActivityIndicator size="small" color={COLORS.white} /> : <Search size={20} color={COLORS.white} />}
              </AnimatedPressable>
            </View>

            {lookupUser && (
              <View style={{ marginTop: 14, backgroundColor: COLORS.primaryMuted, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
                    {getInitials(lookupUser.name)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, fontFamily: 'Nunito_600SemiBold' }}>{lookupUser.name}</Text>
                  <Text style={{ fontSize: 12, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular' }}>{lookupUser.esewa_id}</Text>
                </View>
                <CheckCircle size={20} color={COLORS.success} />
              </View>
            )}
          </View>

          {/* Amount */}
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

          {/* Description */}
          <View style={{ backgroundColor: COLORS.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.border }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
              Description (optional)
            </Text>
            <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, paddingVertical: 12 }}>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="What's this for?"
                placeholderTextColor={COLORS.textTertiary}
                style={{ fontSize: 15, color: COLORS.text, fontFamily: 'Nunito_400Regular', minHeight: 60 }}
                multiline
                returnKeyType="done"
              />
            </View>
          </View>

          {/* Send Button */}
          <AnimatedPressable
            onPress={() => {
              if (!lookupUser) { Alert.alert('Recipient required', 'Please search and select a recipient'); return; }
              if (!amount || Number(amount) <= 0) { Alert.alert('Invalid amount', 'Please enter a valid amount'); return; }
              console.log('[SendMoney] Proceeding to PIN entry');
              setStep('pin');
            }}
            disabled={!lookupUser || !amount}
            style={{
              backgroundColor: COLORS.primary,
              borderRadius: 14,
              height: 56,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 10,
              boxShadow: '0 4px 12px rgba(96,187,70,0.3)',
              opacity: (!lookupUser || !amount) ? 0.5 : 1,
            }}
          >
            <Send size={20} color={COLORS.white} />
            <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
              Send {amount ? amountDisplay : 'Money'}
            </Text>
          </AnimatedPressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
