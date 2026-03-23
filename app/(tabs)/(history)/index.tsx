import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowUpRight, ArrowDownLeft, Plus, ShoppingBag,
  CreditCard, Smartphone, Zap, Wifi, Clock,
} from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { apiGet } from '@/utils/api';
import { formatNPR, formatDate } from '@/utils/format';

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  created_at: string;
  reference_id: string;
  status: string;
  sender_name?: string;
  receiver_name?: string;
}

const FILTERS = ['All', 'Sent', 'Received', 'Payments'] as const;
type Filter = typeof FILTERS[number];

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

function SkeletonItem() {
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
    <Animated.View style={{ opacity, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.divider }}>
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.surfaceSecondary }} />
      <View style={{ flex: 1, gap: 8 }}>
        <View style={{ width: '60%', height: 14, borderRadius: 7, backgroundColor: COLORS.surfaceSecondary }} />
        <View style={{ width: '40%', height: 12, borderRadius: 6, backgroundColor: COLORS.surfaceSecondary }} />
      </View>
      <View style={{ width: 80, height: 14, borderRadius: 7, backgroundColor: COLORS.surfaceSecondary }} />
    </Animated.View>
  );
}

export default function HistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState<Filter>('All');

  const LIMIT = 20;

  const fetchTransactions = useCallback(async (reset = false) => {
    const currentOffset = reset ? 0 : offset;
    console.log('[History] Fetching transactions, offset:', currentOffset, 'filter:', filter);
    if (!reset && loadingMore) return;
    if (reset) setLoading(true);
    else setLoadingMore(true);

    try {
      const data = await apiGet<{ transactions: Transaction[] }>(
        `/api/transactions?limit=${LIMIT}&offset=${currentOffset}`
      );
      const fetched = data.transactions || [];
      console.log('[History] Fetched', fetched.length, 'transactions');
      if (reset) {
        setTransactions(fetched);
        setOffset(fetched.length);
      } else {
        setTransactions((prev) => [...prev, ...fetched]);
        setOffset((prev) => prev + fetched.length);
      }
      setHasMore(fetched.length === LIMIT);
    } catch (err: any) {
      console.log('[History] Error:', err.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [offset, filter, loadingMore]);

  useEffect(() => {
    fetchTransactions(true);
  }, []);

  const onRefresh = useCallback(async () => {
    console.log('[History] Pull to refresh');
    setRefreshing(true);
    setOffset(0);
    setHasMore(true);
    await fetchTransactions(true);
    setRefreshing(false);
  }, []);

  const filteredTransactions = transactions.filter((tx) => {
    if (filter === 'All') return true;
    if (filter === 'Sent') return tx.type === 'send';
    if (filter === 'Received') return tx.type === 'receive' || tx.type === 'load';
    if (filter === 'Payments') return ['payment', 'mobile_recharge', 'electricity', 'internet', 'ticket'].includes(tx.type);
    return true;
  });

  const renderItem = ({ item: tx, index }: { item: Transaction; index: number }) => {
    const { Icon, color, bg } = getTransactionIcon(tx.type);
    const isCredit = tx.type === 'receive' || tx.type === 'load';
    const amountColor = isCredit ? COLORS.success : COLORS.danger;
    const amountPrefix = isCredit ? '+' : '-';
    const amountDisplay = formatNPR(tx.amount);
    const dateDisplay = formatDate(tx.created_at);
    const typeLabel = tx.type.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());

    return (
      <AnimatedPressable
        onPress={() => { console.log('[History] Transaction pressed:', tx.id); router.push(`/transaction/${tx.id}`); }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 20,
          paddingVertical: 14,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.divider,
          backgroundColor: COLORS.surface,
        }}
      >
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={20} color={color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.text, fontFamily: 'Nunito_600SemiBold' }}>
            {typeLabel}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 12, color: COLORS.textTertiary, fontFamily: 'Nunito_400Regular', marginTop: 2 }}>
            {tx.description || tx.reference_id}
          </Text>
          <Text style={{ fontSize: 11, color: COLORS.textTertiary, fontFamily: 'Nunito_400Regular', marginTop: 1 }}>
            {dateDisplay}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: amountColor, fontFamily: 'Nunito_700Bold' }}>
            {amountPrefix}{amountDisplay}
          </Text>
          <View style={{
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 6,
            backgroundColor: tx.status === 'completed' ? 'rgba(72,187,120,0.12)' : tx.status === 'pending' ? 'rgba(246,173,85,0.12)' : 'rgba(229,62,62,0.12)',
          }}>
            <Text style={{
              fontSize: 10,
              fontWeight: '600',
              fontFamily: 'Nunito_600SemiBold',
              color: tx.status === 'completed' ? COLORS.success : tx.status === 'pending' ? COLORS.warning : COLORS.danger,
            }}>
              {(tx.status || 'completed').toUpperCase()}
            </Text>
          </View>
        </View>
      </AnimatedPressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Header */}
      <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 16, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold', letterSpacing: -0.3, marginBottom: 16 }}>
          Transaction History
        </Text>
        {/* Filter tabs */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {FILTERS.map((f) => {
            const isActive = filter === f;
            return (
              <AnimatedPressable
                key={f}
                onPress={() => { console.log('[History] Filter changed to:', f); setFilter(f); }}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 20,
                  backgroundColor: isActive ? COLORS.primary : COLORS.surfaceSecondary,
                  borderWidth: 1,
                  borderColor: isActive ? COLORS.primary : COLORS.border,
                }}
              >
                <Text style={{
                  fontSize: 13,
                  fontWeight: '600',
                  fontFamily: 'Nunito_600SemiBold',
                  color: isActive ? COLORS.white : COLORS.textSecondary,
                }}>
                  {f}
                </Text>
              </AnimatedPressable>
            );
          })}
        </View>
      </View>

      {loading ? (
        <View style={{ backgroundColor: COLORS.surface }}>
          {[...Array(8)].map((_, i) => <SkeletonItem key={i} />)}
        </View>
      ) : (
        <FlatList
          data={filteredTransactions}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{ paddingBottom: 120, backgroundColor: COLORS.surface }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
          onEndReached={() => { if (hasMore && !loadingMore) fetchTransactions(false); }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={COLORS.primary} style={{ padding: 20 }} /> : null}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', padding: 48 }}>
              <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: COLORS.primaryMuted, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                <Clock size={28} color={COLORS.primary} />
              </View>
              <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold', marginBottom: 8 }}>
                No transactions found
              </Text>
              <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', textAlign: 'center', maxWidth: 260 }}>
                {filter === 'All' ? 'Your transaction history will appear here' : `No ${filter.toLowerCase()} transactions yet`}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}
