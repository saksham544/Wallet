import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Animated,
  Alert,
  Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useWallet } from '@/contexts/WalletContext';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Share2, Download } from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { getInitials } from '@/utils/format';
import QRCode from 'react-native-qrcode-svg';

export default function MyQRScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { wallet } = useWallet();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 10, bounciness: 8 }),
    ]).start();
  }, []);

  const qrValue = wallet?.esewa_id
    ? JSON.stringify({ esewa_id: wallet.esewa_id, name: user?.name || '' })
    : 'esewa://no-wallet';

  const handleShare = async () => {
    console.log('[MyQR] Share button pressed');
    try {
      await Share.share({
        message: `Pay me on eSewa!\neSewa ID: ${wallet?.esewa_id || 'N/A'}\nName: ${user?.name || ''}`,
        title: 'My eSewa QR Code',
      });
    } catch (err: any) {
      console.log('[MyQR] Share error:', err.message);
    }
  };

  const handleDownload = () => {
    console.log('[MyQR] Download button pressed');
    Alert.alert('Download QR', 'QR code download will be available in the next update');
  };

  const initials = getInitials(user?.name);

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim, backgroundColor: COLORS.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32, paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 32 }}>
          <AnimatedPressable
            onPress={() => { console.log('[MyQR] Back pressed'); router.back(); }}
            style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border }}
          >
            <ArrowLeft size={20} color={COLORS.text} />
          </AnimatedPressable>
          <Text style={{ fontSize: 20, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold' }}>
            My QR Code
          </Text>
        </View>

        {/* QR Card */}
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <View style={{
            backgroundColor: COLORS.surface,
            borderRadius: 24,
            padding: 32,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: COLORS.border,
            boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
            marginBottom: 24,
          }}>
            {/* Avatar */}
            <View style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: COLORS.primary,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
              boxShadow: '0 4px 12px rgba(96,187,70,0.3)',
            }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.white, fontFamily: 'Nunito_800ExtraBold' }}>
                {initials}
              </Text>
            </View>

            <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold', marginBottom: 4 }}>
              {user?.name || 'eSewa User'}
            </Text>
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginBottom: 28 }}>
              {wallet?.esewa_id || 'No wallet'}
            </Text>

            {/* QR Code */}
            <View style={{
              padding: 16,
              backgroundColor: COLORS.white,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: COLORS.border,
              marginBottom: 20,
            }}>
              {wallet?.esewa_id ? (
                <QRCode
                  value={qrValue}
                  size={200}
                  color={COLORS.text}
                  backgroundColor={COLORS.white}
                  logo={undefined}
                />
              ) : (
                <View style={{ width: 200, height: 200, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', textAlign: 'center' }}>
                    Set up your wallet to generate QR code
                  </Text>
                </View>
              )}
            </View>

            <View style={{ backgroundColor: COLORS.primaryMuted, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.primary, fontFamily: 'Nunito_600SemiBold' }}>
                Scan to pay me on eSewa
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Action Buttons */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <AnimatedPressable
            onPress={handleShare}
            style={{
              flex: 1,
              backgroundColor: COLORS.primary,
              borderRadius: 14,
              height: 52,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 8,
              boxShadow: '0 4px 12px rgba(96,187,70,0.3)',
            }}
          >
            <Share2 size={18} color={COLORS.white} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
              Share QR
            </Text>
          </AnimatedPressable>
          <AnimatedPressable
            onPress={handleDownload}
            style={{
              flex: 1,
              backgroundColor: COLORS.surface,
              borderRadius: 14,
              height: 52,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 8,
              borderWidth: 1,
              borderColor: COLORS.border,
            }}
          >
            <Download size={18} color={COLORS.text} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold' }}>
              Download
            </Text>
          </AnimatedPressable>
        </View>
      </ScrollView>
    </Animated.View>
  );
}
