import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Animated,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, ArrowUpRight, ArrowDownLeft, Plus,
  ShoppingBag, CreditCard, Smartphone, Zap, Wifi, AlertCircle,
} from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { apiGet } from '@/utils/api';
import { formatNPR, formatFullDate } from '@/utils/format';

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
  sender_esewa_id?: string;
  receiver_esewa_id?: string;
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

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.divider }}>
      <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', flex: 1 }}>
        {label}
      </Text>
      <Text selectable style={{ fontSize: 14, fontWeight: '600', color: COLORS.text, fontFamily: 'Nunito_600SemiBold', flex: 1, textAlign: 'right' }}>
        {value}
      </Text>
    </View>
  );
}

export default function TransactionDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadTransaction();
  }, [id]);

  const loadTransaction = async () => {
    console.log('[TxDetail] Loading transaction:', id);
    setLoading(true);
    setError('');
    try {
      const data = await apiGet<Transaction>(`/api/transactions/${id}`);
      setTransaction(data);
      console.log('[TxDetail] Transaction loaded:', data.reference_id);
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    } catch (err: any) {
      console.log('[TxDetail] Error:', err.message);
      setError(err.message || 'Could not load transaction details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  if (error || !transaction) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: 'rgba(229,62,62,0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
          <AlertCircle size={28} color={COLORS.danger} />
        </View>
        <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold', marginBottom: 8 }}>
          Couldn't load transaction
        </Text>
        <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', textAlign: 'center', marginBottom: 24 }}>
          {error}
        </Text>
        <AnimatedPressable onPress={loadTransaction} style={{ backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>Try again</Text>
        </AnimatedPressable>
      </View>
    );
  }

  const { Icon, color, bg } = getTransactionIcon(transaction.type);
  const isCredit = transaction.type === 'receive' || transaction.type === 'load';
  const amountColor = isCredit ? COLORS.success : COLORS.danger;
  const amountPrefix = isCredit ? '+' : '-';
  const amountDisplay = formatNPR(transaction.amount);
  const typeLabel = transaction.type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const dateDisplay = formatFullDate(transaction.created_at);
  const status = transaction.status || 'completed';

  const statusColor = status === 'completed' ? COLORS.success : status === 'pending' ? COLORS.warning : COLORS.danger;
  const statusBg = status === 'completed' ? 'rgba(72,187,120,0.12)' : status === 'pending' ? 'rgba(246,173,85,0.12)' : 'rgba(229,62,62,0.12)';

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim, backgroundColor: COLORS.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, marginBottom: 24 }}>
          <AnimatedPressable
            onPress={() => { console.log('[TxDetail] Back pressed'); router.back(); }}
            style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border }}
          >
            <ArrowLeft size={20} color={COLORS.text} />
          </AnimatedPressable>
          <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold' }}>
            Transaction Details
          </Text>
        </View>

        {/* Amount Hero */}
        <View style={{ alignItems: 'center', paddingVertical: 32, paddingHorizontal: 20, marginBottom: 8 }}>
          <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            <Icon size={32} color={color} />
          </View>
          <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 8 }}>
            {typeLabel}
          </Text>
          <Text style={{ fontSize: 40, fontWeight: '800', color: amountColor, fontFamily: 'Nunito_800ExtraBold', letterSpacing: -0.5 }}>
            {amountPrefix}{amountDisplay}
          </Text>
          <View style={{ marginTop: 12, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: statusBg }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: statusColor, fontFamily: 'Nunito_700Bold' }}>
              {status.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Details Card */}
        <View style={{ marginHorizontal: 20, backgroundColor: COLORS.surface, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: COLORS.border, marginBottom: 16 }}>
          {transaction.sender_name && <DetailRow label="From" value={transaction.sender_name} />}
          {transaction.receiver_name && <DetailRow label="To" value={transaction.receiver_name} />}
          {transaction.description && <DetailRow label="Description" value={transaction.description} />}
          <DetailRow label="Reference ID" value={transaction.reference_id} />
          <DetailRow label="Date & Time" value={dateDisplay} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 14 }}>
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular' }}>Status</Text>
            <View style={{ paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, backgroundColor: statusBg }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: statusColor, fontFamily: 'Nunito_700Bold' }}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </Text>
            </View>
          </View>
        </View>

        {/* Report Issue */}
        <View style={{ marginHorizontal: 20 }}>
          <AnimatedPressable
            onPress={() => {
              console.log('[TxDetail] Report issue pressed for:', transaction.id);
              Alert.alert('Report Issue', 'Our support team will review this transaction.\n\nRef: ' + transaction.reference_id, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Submit report', onPress: () => Alert.alert('Reported', 'Your report has been submitted') },
              ]);
            }}
            style={{
              backgroundColor: 'rgba(229,62,62,0.06)',
              borderRadius: 14,
              height: 52,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: 'rgba(229,62,62,0.15)',
              flexDirection: 'row',
              gap: 8,
            }}
          >
            <AlertCircle size={18} color={COLORS.danger} />
            <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.danger, fontFamily: 'Nunito_600SemiBold' }}>
              Report an issue
            </Text>
          </AnimatedPressable>
        </View>
      </ScrollView>
    </Animated.View>
  );
}
