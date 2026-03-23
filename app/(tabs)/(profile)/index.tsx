import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Animated,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useWallet } from '@/contexts/WalletContext';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Clock, QrCode, Shield, HelpCircle, Info,
  ChevronRight, LogOut,
} from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { formatNPR, getInitials } from '@/utils/format';

interface MenuItem {
  icon: any;
  label: string;
  color: string;
  onPress: () => void;
  danger?: boolean;
}

function MenuRow({ icon: Icon, label, color, onPress, danger }: MenuItem) {
  return (
    <AnimatedPressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        gap: 14,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.divider,
      }}
    >
      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: danger ? 'rgba(229,62,62,0.1)' : COLORS.primaryMuted, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={18} color={danger ? COLORS.danger : color} />
      </View>
      <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: danger ? COLORS.danger : COLORS.text, fontFamily: 'Nunito_600SemiBold' }}>
        {label}
      </Text>
      <ChevronRight size={18} color={COLORS.textTertiary} />
    </AnimatedPressable>
  );
}

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { wallet } = useWallet();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  const handleSignOut = () => {
    console.log('[Profile] Sign out pressed');
    Alert.alert(
      'Sign out?',
      'You will need to sign in again to access your wallet',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            console.log('[Profile] Confirming sign out');
            await signOut();
            router.replace('/auth-screen');
          },
        },
      ]
    );
  };

  const initials = getInitials(user?.name);
  const balanceDisplay = formatNPR(wallet?.balance ?? 0);

  const menuItems: MenuItem[] = [
    { icon: Clock, label: 'Transaction History', color: COLORS.primary, onPress: () => { console.log('[Profile] Transaction History pressed'); router.push('/(tabs)/(history)'); } },
    { icon: QrCode, label: 'My QR Code', color: '#3B82F6', onPress: () => { console.log('[Profile] My QR Code pressed'); router.push('/my-qr'); } },
    { icon: Shield, label: 'Change PIN', color: '#8B5CF6', onPress: () => { console.log('[Profile] Change PIN pressed'); Alert.alert('Coming soon', 'PIN change will be available soon'); } },
    { icon: HelpCircle, label: 'Help & Support', color: '#F97316', onPress: () => { console.log('[Profile] Help & Support pressed'); Alert.alert('Support', 'Contact us at support@esewa.com.np'); } },
    { icon: Info, label: 'About eSewa', color: '#14B8A6', onPress: () => { console.log('[Profile] About eSewa pressed'); Alert.alert('eSewa', 'Version 1.0.0\nNepal\'s #1 Digital Wallet'); } },
  ];

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim, backgroundColor: COLORS.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold', letterSpacing: -0.3 }}>
            Profile
          </Text>
        </View>

        {/* Profile Card */}
        <View style={{ marginHorizontal: 20, marginBottom: 24, backgroundColor: COLORS.surface, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: COLORS.border, boxShadow: '0 2px 12px rgba(0,0,0,0.05)', alignItems: 'center' }}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: COLORS.primary,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
            boxShadow: '0 4px 16px rgba(96,187,70,0.3)',
          }}>
            <Text style={{ fontSize: 28, fontWeight: '800', color: COLORS.white, fontFamily: 'Nunito_800ExtraBold' }}>
              {initials}
            </Text>
          </View>
          <Text style={{ fontSize: 20, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold', marginBottom: 4 }}>
            {user?.name || 'User'}
          </Text>
          <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginBottom: 16 }}>
            {user?.email}
          </Text>

          {/* Stats row */}
          <View style={{ flexDirection: 'row', width: '100%', gap: 12 }}>
            <View style={{ flex: 1, backgroundColor: COLORS.primaryMuted, borderRadius: 14, padding: 14, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 4 }}>
                BALANCE
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.primary, fontFamily: 'Nunito_800ExtraBold' }}>
                {balanceDisplay}
              </Text>
            </View>
            <View style={{ flex: 1, backgroundColor: COLORS.surfaceSecondary, borderRadius: 14, padding: 14, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 4 }}>
                ESEWA ID
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold' }} numberOfLines={1}>
                {wallet?.esewa_id || '—'}
              </Text>
            </View>
          </View>
        </View>

        {/* Menu */}
        <View style={{ marginHorizontal: 20, backgroundColor: COLORS.surface, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden', marginBottom: 16 }}>
          {menuItems.map((item, i) => (
            <MenuRow key={i} {...item} />
          ))}
        </View>

        {/* Sign Out */}
        <View style={{ marginHorizontal: 20 }}>
          <AnimatedPressable
            onPress={handleSignOut}
            style={{
              backgroundColor: 'rgba(229,62,62,0.08)',
              borderRadius: 14,
              height: 52,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 10,
              borderWidth: 1,
              borderColor: 'rgba(229,62,62,0.2)',
            }}
          >
            <LogOut size={18} color={COLORS.danger} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.danger, fontFamily: 'Nunito_700Bold' }}>
              Sign out
            </Text>
          </AnimatedPressable>
        </View>
      </ScrollView>
    </Animated.View>
  );
}
