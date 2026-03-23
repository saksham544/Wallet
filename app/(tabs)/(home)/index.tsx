import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Animated,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useWallet } from '@/contexts/WalletContext';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  ShoppingBag,
  Send,
  Download,
  CreditCard,
  QrCode,
  Smartphone,
  Zap,
  Wifi,
} from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { apiGet } from '@/utils/api';
import { formatNPR, formatDate, getInitials } from '@/utils/format';

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  created_at: string;
  sender_id: string;
  receiver_id: string;
  sender_name?: string;
  receiver_name?: string;
  reference_id: string;
  status: string;
}

function SkeletonLine({ width, height = 14 }: { width: number | string; height?: number }) {
  const opacity = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View
      style={{ width, height, borderRadius: height / 2, backgroundColor: COLORS.surfaceSecondary, opacity }}
    />
  );
}

function SkeletonCard() {
  return (
    <View style={{ backgroundColor: COLORS.surface, borderRadius: 16, padding: 16, marginBottom: 12, gap: 10, borderWidth: 1, borderColor: COLORS.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <SkeletonLine width={40} height={40} />
        <View style={{ flex: 1, gap: 8 }}>
          <SkeletonLine width="60%" height={14} />
          <SkeletonLine width="40%" height={12} />
        </View>
        <SkeletonLine width={80} height={14} />
      </View>
    </View>
  );
}

function getTransactionIcon(type: string) {
  switch (type) {
    case 'send': return { Icon: ArrowUpRight, color: COLORS.danger, bg: 'rgba(229,62,62,0.1)' };
    case 'receive': return { Icon: ArrowDownLeft, color: COLORS.success, bg: 'rgba(72,187,120,0.1)' };
    case 'load': return { Icon: Plus, color: '#3B82F6', bg: 'rgba(59,130,246,0.1)' };
    case 'payment': return { Icon: ShoppingBag, color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)' };
    case 'mobile_recharge': return { Icon: Smartphone, color: '#F97316', bg: 'rgba(249,115,22,0.1)' };
    case 'electricity': return { Icon: Zap, color: '#EAB308', bg: 'rgba(234,179,8,0.1)' };
    case 'internet': return { Icon: Wifi, color: '#14B8A6', bg: 'rgba(20,184,166,0.1)' };
    default: return { Icon: CreditCard, color: COLORS.textSecondary, bg: COLORS.surfaceSecondary };
  }
}

function QuickAction({ icon: Icon, label, color, onPress }: { icon: any; label: string; color: string; onPress: () => void }) {
  return (
    <AnimatedPressable onPress={onPress} style={{ alignItems: 'center', gap: 8, flex: 1 }}>
      <View style={{
        width: 56,
        height: 56,
        borderRadius: 16,
        backgroundColor: COLORS.surface,
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        borderWidth: 1,
        borderColor: COLORS.border,
      }}>
        <Icon size={22} color={color} />
      </View>
      <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', textAlign: 'center' }}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { wallet, walletLoading, fetchWallet } = useWallet();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [txLoading, setTxLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadTransactions = useCallback(async () => {
    console.log('[Home] Loading recent transactions...');
    try {
      const data = await apiGet<{ transactions: Transaction[] }>('/api/transactions?limit=5&offset=0');
      setTransactions(data.transactions || []);
      console.log('[Home] Transactions loaded:', data.transactions?.length);
    } catch (err: any) {
      console.log('[Home] Transaction load error:', err.message);
    } finally {
      setTxLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTransactions();
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  const onRefresh = useCallback(async () => {
    console.log('[Home] Pull to refresh triggered');
    setRefreshing(true);
    await Promise.all([fetchWallet(), loadTransactions()]);
    setRefreshing(false);
  }, [fetchWallet, loadTransactions]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const firstName = user?.name?.split(' ')[0] || 'there';
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const balanceDisplay = formatNPR(wallet?.balance ?? 0);

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim, backgroundColor: COLORS.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 120, paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
          <View>
            <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold', letterSpacing: -0.3 }}>
              {greeting()}, {firstName}!
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginTop: 2 }}>
              {today}
            </Text>
          </View>
          <View style={{
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: COLORS.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
              {getInitials(user?.name)}
            </Text>
          </View>
        </View>

        {/* Balance Card */}
        <View style={{
          borderRadius: 24,
          padding: 24,
          marginBottom: 24,
          overflow: 'hidden',
          backgroundColor: COLORS.primary,
          boxShadow: '0 8px 24px rgba(96,187,70,0.35)',
        }}>
          <View style={{ position: 'absolute', top: -20, right: -20, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.08)' }} />
          <View style={{ position: 'absolute', bottom: -30, left: -10, width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.06)' }} />

          <Text style={{ fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.8)', fontFamily: 'Nunito_600SemiBold', marginBottom: 8 }}>
            Wallet Balance
          </Text>
          {walletLoading ? (
            <View style={{ gap: 8 }}>
              <SkeletonLine width={180} height={36} />
              <SkeletonLine width={120} height={14} />
            </View>
          ) : (
            <>
              <Text style={{ fontSize: 36, fontWeight: '800', color: COLORS.white, fontFamily: 'Nunito_800ExtraBold', letterSpacing: -0.5 }}>
                {balanceDisplay}
              </Text>
              <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', fontFamily: 'Nunito_400Regular', marginTop: 6 }}>
                eSewa ID: {wallet?.esewa_id || '—'}
              </Text>
            </>
          )}
        </View>

        {/* Quick Actions */}
        <View style={{
          backgroundColor: COLORS.surface,
          borderRadius: 20,
          padding: 20,
          marginBottom: 24,
          boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
          borderWidth: 1,
          borderColor: COLORS.border,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <QuickAction
              icon={Send}
              label="Send Money"
              color={COLORS.primary}
              onPress={() => { console.log('[Home] Send Money pressed'); router.push('/send-money'); }}
            />
            <QuickAction
              icon={Download}
              label="Load Money"
              color="#3B82F6"
              onPress={() => { console.log('[Home] Load Money pressed'); router.push('/load-money'); }}
            />
            <QuickAction
              icon={CreditCard}
              label="Pay"
              color="#8B5CF6"
              onPress={() => { console.log('[Home] Pay pressed'); router.push('/pay'); }}
            />
            <QuickAction
              icon={QrCode}
              label="Scan QR"
              color={COLORS.primaryDark}
              onPress={() => { console.log('[Home] Scan QR pressed'); router.push('/(tabs)/(scan)'); }}
            />
          </View>
        </View>

        {/* Recent Transactions */}
        <View style={{ marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold' }}>
              Recent Transactions
            </Text>
            <AnimatedPressable onPress={() => { console.log('[Home] View all transactions pressed'); router.push('/(tabs)/(history)'); }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.primary, fontFamily: 'Nunito_600SemiBold' }}>
                View all
              </Text>
            </AnimatedPressable>
          </View>

          {txLoading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : transactions.length === 0 ? (
            <View style={{
              backgroundColor: COLORS.surface,
              borderRadius: 16,
              padding: 32,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: COLORS.border,
            }}>
              <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.primaryMuted, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <CreditCard size={24} color={COLORS.primary} />
              </View>
              <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold', marginBottom: 4 }}>
                No transactions yet
              </Text>
              <Text style={{ fontSize: 13, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', textAlign: 'center' }}>
                Send money or load your wallet to get started
              </Text>
            </View>
          ) : (
            transactions.map((tx, index) => {
              const { Icon, color, bg } = getTransactionIcon(tx.type);
              const isCredit = tx.type === 'receive' || tx.type === 'load';
              const amountColor = isCredit ? COLORS.success : COLORS.danger;
              const amountPrefix = isCredit ? '+' : '-';
              const amountDisplay = formatNPR(tx.amount);
              const dateDisplay = formatDate(tx.created_at);
              const desc = tx.description || tx.type;

              return (
                <AnimatedPressable
                  key={tx.id}
                  onPress={() => { console.log('[Home] Transaction pressed:', tx.id); router.push(`/transaction/${tx.id}`); }}
                  style={{
                    backgroundColor: COLORS.surface,
                    borderRadius: 16,
                    padding: 14,
                    marginBottom: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                    boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                  }}
                >
                  <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={20} color={color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '600', color: COLORS.text, fontFamily: 'Nunito_600SemiBold' }}>
                      {desc}
                    </Text>
                    <Text style={{ fontSize: 12, color: COLORS.textTertiary, fontFamily: 'Nunito_400Regular', marginTop: 2 }}>
                      {dateDisplay}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: amountColor, fontFamily: 'Nunito_700Bold' }}>
                    {amountPrefix}{amountDisplay}
                  </Text>
                </AnimatedPressable>
              );
            })
          )}
        </View>
      </ScrollView>
    </Animated.View>
  );
}
