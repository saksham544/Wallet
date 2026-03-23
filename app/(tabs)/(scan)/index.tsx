import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QrCode, X, ChevronRight, AlertCircle } from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { apiGet, apiPost } from '@/utils/api';
import { formatNPR } from '@/utils/format';
import { PinDots, PinKeypad } from '@/components/PinKeypad';
import * as Haptics from 'expo-haptics';

interface ScannedData {
  esewa_id: string;
  amount?: string;
  name?: string;
}

interface LookupUser {
  name: string;
  esewa_id: string;
}

export default function ScanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [scannedData, setScannedData] = useState<ScannedData | null>(null);
  const [showSheet, setShowSheet] = useState(false);
  const [amount, setAmount] = useState('');
  const [lookupUser, setLookupUser] = useState<LookupUser | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [pin, setPin] = useState('');
  const [step, setStep] = useState<'amount' | 'pin'>('amount');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);

  const sheetAnim = useRef(new Animated.Value(400)).current;

  const openSheet = () => {
    setShowSheet(true);
    Animated.spring(sheetAnim, { toValue: 0, useNativeDriver: true, speed: 14, bounciness: 4 }).start();
  };

  const closeSheet = () => {
    Animated.timing(sheetAnim, { toValue: 400, duration: 250, useNativeDriver: true }).start(() => {
      setShowSheet(false);
      setScanned(false);
      setScannedData(null);
      setAmount('');
      setPin('');
      setStep('amount');
      setLookupUser(null);
      setSuccess(false);
    });
  };

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    console.log('[Scan] QR code scanned:', data);

    if (Platform.OS === 'ios') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    let parsed: ScannedData;
    try {
      const json = JSON.parse(data);
      parsed = { esewa_id: json.esewa_id || data, name: json.name, amount: json.amount };
    } catch {
      if (data.startsWith('esewa://pay?')) {
        const params = new URLSearchParams(data.replace('esewa://pay?', ''));
        parsed = { esewa_id: params.get('id') || data, amount: params.get('amount') || '' };
      } else {
        parsed = { esewa_id: data };
      }
    }

    setScannedData(parsed);
    if (parsed.amount) setAmount(parsed.amount);

    // Lookup user
    setLookupLoading(true);
    try {
      const user = await apiGet<LookupUser>(`/api/users/lookup?esewa_id=${encodeURIComponent(parsed.esewa_id)}`);
      setLookupUser(user);
      console.log('[Scan] Looked up user:', user.name);
    } catch (err: any) {
      console.log('[Scan] Lookup error:', err.message);
    } finally {
      setLookupLoading(false);
    }

    openSheet();
  };

  useEffect(() => {
    if (pin.length === 4 && step === 'pin') {
      handleSend();
    }
  }, [pin, step]);

  const handleSend = async () => {
    if (!scannedData?.esewa_id || !amount) return;
    console.log('[Scan] Sending money to:', scannedData.esewa_id, 'amount:', amount);
    setSending(true);
    try {
      await apiPost('/api/wallet/send', {
        receiver_esewa_id: scannedData.esewa_id,
        amount: Number(amount),
        pin,
        description: `QR payment to ${lookupUser?.name || scannedData.esewa_id}`,
      });
      console.log('[Scan] Payment successful');
      if (Platform.OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setSuccess(true);
    } catch (err: any) {
      console.log('[Scan] Send error:', err.message);
      Alert.alert('Payment failed', err.message || 'Could not complete payment');
      setPin('');
      setStep('amount');
    } finally {
      setSending(false);
    }
  };

  if (!permission) {
    return <View style={{ flex: 1, backgroundColor: '#000' }} />;
  }

  if (!permission.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <View style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: COLORS.primaryMuted, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <AlertCircle size={32} color={COLORS.primary} />
        </View>
        <Text style={{ fontSize: 20, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold', textAlign: 'center', marginBottom: 8 }}>
          Camera access needed
        </Text>
        <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', textAlign: 'center', marginBottom: 24 }}>
          Allow camera access to scan eSewa QR codes for payments
        </Text>
        <AnimatedPressable
          onPress={() => { console.log('[Scan] Request camera permission pressed'); requestPermission(); }}
          style={{ backgroundColor: COLORS.primary, borderRadius: 14, paddingHorizontal: 32, paddingVertical: 14 }}
        >
          <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
            Allow Camera Access
          </Text>
        </AnimatedPressable>
      </View>
    );
  }

  const amountDisplay = formatNPR(Number(amount) || 0);

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
      />

      {/* Overlay */}
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        {/* Top bar */}
        <View style={{ position: 'absolute', top: insets.top + 16, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
            Scan QR Code
          </Text>
          <AnimatedPressable
            onPress={() => { console.log('[Scan] My QR Code pressed'); router.push('/my-qr'); }}
            style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}
          >
            <QrCode size={16} color={COLORS.white} />
            <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.white, fontFamily: 'Nunito_600SemiBold' }}>
              My QR
            </Text>
          </AnimatedPressable>
        </View>

        {/* Scanner frame */}
        <View style={{ width: 240, height: 240, position: 'relative' }}>
          {/* Corner brackets */}
          {[
            { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 },
            { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 },
            { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 },
            { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 },
          ].map((style, i) => (
            <View key={i} style={{ position: 'absolute', width: 32, height: 32, borderColor: COLORS.primary, borderRadius: 4, ...style }} />
          ))}
        </View>

        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, fontFamily: 'Nunito_400Regular', marginTop: 24, textAlign: 'center' }}>
          Point camera at an eSewa QR code
        </Text>
      </View>

      {/* Bottom Sheet Modal */}
      <Modal visible={showSheet} transparent animationType="none" onRequestClose={closeSheet}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <Animated.View style={{
            backgroundColor: COLORS.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingBottom: insets.bottom + 24,
            transform: [{ translateY: sheetAnim }],
          }}>
            {/* Handle */}
            <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 8 }}>
              <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.border }} />
            </View>

            {/* Close */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold' }}>
                {success ? 'Payment Sent!' : step === 'pin' ? 'Enter PIN' : 'Send Payment'}
              </Text>
              <AnimatedPressable onPress={closeSheet} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.surfaceSecondary, alignItems: 'center', justifyContent: 'center' }}>
                <X size={16} color={COLORS.textSecondary} />
              </AnimatedPressable>
            </View>

            {success ? (
              <View style={{ alignItems: 'center', paddingHorizontal: 24, paddingBottom: 8 }}>
                <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(72,187,120,0.12)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 36 }}>✓</Text>
                </View>
                <Text style={{ fontSize: 28, fontWeight: '800', color: COLORS.success, fontFamily: 'Nunito_800ExtraBold', marginBottom: 4 }}>
                  {amountDisplay}
                </Text>
                <Text style={{ fontSize: 15, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginBottom: 24 }}>
                  Sent to {lookupUser?.name || scannedData?.esewa_id}
                </Text>
                <AnimatedPressable
                  onPress={closeSheet}
                  style={{ backgroundColor: COLORS.primary, borderRadius: 14, height: 52, width: '100%', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>Done</Text>
                </AnimatedPressable>
              </View>
            ) : step === 'amount' ? (
              <View style={{ paddingHorizontal: 24 }}>
                {/* Receiver info */}
                <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 14, padding: 16, marginBottom: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primaryMuted, alignItems: 'center', justifyContent: 'center' }}>
                    {lookupLoading ? (
                      <ActivityIndicator size="small" color={COLORS.primary} />
                    ) : (
                      <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.primary, fontFamily: 'Nunito_700Bold' }}>
                        {(lookupUser?.name || scannedData?.esewa_id || '?')[0].toUpperCase()}
                      </Text>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, fontFamily: 'Nunito_600SemiBold' }}>
                      {lookupUser?.name || 'Unknown User'}
                    </Text>
                    <Text style={{ fontSize: 13, color: COLORS.textTertiary, fontFamily: 'Nunito_400Regular' }}>
                      {scannedData?.esewa_id}
                    </Text>
                  </View>
                </View>

                {/* Amount */}
                <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
                  Amount (NPR)
                </Text>
                <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, height: 52, flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                  <Text style={{ fontSize: 16, color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginRight: 8 }}>रू</Text>
                  <TextInput
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0.00"
                    placeholderTextColor={COLORS.textTertiary}
                    style={{ flex: 1, fontSize: 18, color: COLORS.text, fontFamily: 'Nunito_700Bold' }}
                    keyboardType="numeric"
                    autoFocus={!scannedData?.amount}
                  />
                </View>

                <AnimatedPressable
                  onPress={() => {
                    if (!amount || Number(amount) <= 0) {
                      Alert.alert('Invalid amount', 'Please enter a valid amount');
                      return;
                    }
                    console.log('[Scan] Proceeding to PIN, amount:', amount);
                    setStep('pin');
                  }}
                  style={{ backgroundColor: COLORS.primary, borderRadius: 14, height: 52, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}
                >
                  <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
                    Continue
                  </Text>
                  <ChevronRight size={18} color={COLORS.white} />
                </AnimatedPressable>
              </View>
            ) : (
              <View style={{ paddingHorizontal: 24 }}>
                <Text style={{ textAlign: 'center', fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginBottom: 4 }}>
                  Sending {amountDisplay} to {lookupUser?.name || scannedData?.esewa_id}
                </Text>
                <PinDots pin={pin} />
                {sending ? (
                  <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 20 }} />
                ) : (
                  <PinKeypad pin={pin} onPinChange={setPin} />
                )}
                <AnimatedPressable onPress={() => { setStep('amount'); setPin(''); }} style={{ alignItems: 'center', marginTop: 16 }}>
                  <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold' }}>Back</Text>
                </AnimatedPressable>
              </View>
            )}
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}
