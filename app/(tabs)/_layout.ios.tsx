import React, { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { NativeTabs, Icon, Label } from 'expo-router/unstable-native-tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useWallet } from '@/contexts/WalletContext';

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
    fetchWallet();
  }, [user, loading]);

  useEffect(() => {
    if (loading || walletLoading) return;
    if (!user) return;
    if (!walletLoading && wallet === null) {
      const inSetup = segments.includes('setup-wallet' as never);
      if (!inSetup) {
        console.log('[Nav] No wallet found, redirecting to setup-wallet');
        router.replace('/setup-wallet');
      }
    }
  }, [wallet, walletLoading, user, loading]);

  return (
    <NativeTabs>
      <NativeTabs.Trigger name="(home)">
        <Icon sf="house.fill" />
        <Label>Home</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(history)">
        <Icon sf="clock.fill" />
        <Label>History</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(scan)">
        <Icon sf="qrcode" />
        <Label>Scan</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(contacts)">
        <Icon sf="person.2.fill" />
        <Label>Contacts</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(profile)">
        <Icon sf="person.fill" />
        <Label>Profile</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
