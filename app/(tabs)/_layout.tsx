import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import FloatingTabBar from '@/components/FloatingTabBar';
import { useAuth } from '@/contexts/AuthContext';
import { useWallet } from '@/contexts/WalletContext';
import { COLORS } from '@/constants/Colors';

const TABS = [
  { name: '(home)', route: '/(tabs)/(home)' as const, icon: 'home' as const, label: 'Home' },
  { name: '(history)', route: '/(tabs)/(history)' as const, icon: 'history' as const, label: 'History' },
  { name: '(scan)', route: '/(tabs)/(scan)' as const, icon: 'qr_code_scanner' as const, label: 'Scan' },
  { name: '(contacts)', route: '/(tabs)/(contacts)' as const, icon: 'people' as const, label: 'Contacts' },
  { name: '(profile)', route: '/(tabs)/(profile)' as const, icon: 'person' as const, label: 'Profile' },
];

export default function TabLayout() {
  const { user, loading } = useAuth();
  const { wallet, walletLoading, fetchWallet } = useWallet();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading || walletLoading) return;
    if (!user) {
      console.log('[Nav] No user, redirecting to auth-screen');
      router.replace('/auth-screen');
      return;
    }
    // Fetch wallet once user is known
    fetchWallet();
  }, [user, loading]);

  useEffect(() => {
    if (loading || walletLoading) return;
    if (!user) return;
    // After wallet fetch completes
    if (!walletLoading && wallet === null) {
      // Check if we're already on setup-wallet
      const inSetup = segments.includes('setup-wallet' as never);
      if (!inSetup) {
        console.log('[Nav] No wallet found, redirecting to setup-wallet');
        router.replace('/setup-wallet');
      }
    }
  }, [wallet, walletLoading, user, loading]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Slot />
      <FloatingTabBar
        tabs={TABS}
        containerWidth={340}
        borderRadius={35}
        bottomMargin={20}
      />
    </View>
  );
}
