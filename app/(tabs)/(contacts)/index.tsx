import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Modal,
  Alert,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Users, Plus, Send, X, Trash2, Phone } from 'lucide-react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { apiGet, apiPost, apiDelete } from '@/utils/api';
import { getInitials } from '@/utils/format';

interface Contact {
  id: string;
  name: string;
  esewa_id: string;
}

export default function ContactsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEsewaId, setNewEsewaId] = useState('');
  const [adding, setAdding] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchContacts = useCallback(async () => {
    console.log('[Contacts] Fetching contacts...');
    try {
      const data = await apiGet<{ contacts: Contact[] }>('/api/contacts');
      setContacts(data.contacts || []);
      console.log('[Contacts] Loaded', data.contacts?.length, 'contacts');
    } catch (err: any) {
      console.log('[Contacts] Error:', err.message);
    } finally {
      setLoading(false);
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    }
  }, []);

  useEffect(() => {
    fetchContacts();
  }, []);

  const handleAdd = async () => {
    if (!newName.trim() || !newEsewaId.trim()) {
      Alert.alert('Required fields', 'Please enter both name and eSewa ID');
      return;
    }
    console.log('[Contacts] Adding contact:', newName, newEsewaId);
    setAdding(true);
    try {
      const contact = await apiPost<Contact>('/api/contacts', { name: newName.trim(), esewa_id: newEsewaId.trim() });
      setContacts((prev) => [...prev, contact]);
      setShowAddModal(false);
      setNewName('');
      setNewEsewaId('');
      console.log('[Contacts] Contact added:', contact.id);
    } catch (err: any) {
      console.log('[Contacts] Add error:', err.message);
      Alert.alert('Failed to add contact', err.message || 'Please try again');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = (contact: Contact) => {
    console.log('[Contacts] Delete pressed for:', contact.id);
    Alert.alert(
      `Remove ${contact.name}?`,
      'This contact will be removed from your list',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove contact',
          style: 'destructive',
          onPress: async () => {
            console.log('[Contacts] Deleting contact:', contact.id);
            try {
              await apiDelete(`/api/contacts/${contact.id}`);
              setContacts((prev) => prev.filter((c) => c.id !== contact.id));
            } catch (err: any) {
              Alert.alert('Failed to remove', err.message);
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item, index }: { item: Contact; index: number }) => {
    const initials = getInitials(item.name);
    const colors = ['#60BB46', '#3B82F6', '#8B5CF6', '#F97316', '#14B8A6', '#EC4899'];
    const bgColor = colors[item.name.charCodeAt(0) % colors.length];

    return (
      <Animated.View style={{ opacity: fadeAnim }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 20,
          paddingVertical: 14,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.divider,
          backgroundColor: COLORS.surface,
          gap: 14,
        }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: bgColor + '20', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: bgColor + '40' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: bgColor, fontFamily: 'Nunito_700Bold' }}>
              {initials}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, fontFamily: 'Nunito_600SemiBold' }}>
              {item.name}
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.textTertiary, fontFamily: 'Nunito_400Regular', marginTop: 2 }}>
              {item.esewa_id}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <AnimatedPressable
              onPress={() => {
                console.log('[Contacts] Send pressed for:', item.esewa_id);
                router.push({ pathname: '/send-money', params: { esewa_id: item.esewa_id, name: item.name } });
              }}
              style={{ backgroundColor: COLORS.primaryMuted, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Send size={14} color={COLORS.primary} />
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.primary, fontFamily: 'Nunito_600SemiBold' }}>
                Send
              </Text>
            </AnimatedPressable>
            <AnimatedPressable
              onPress={() => handleDelete(item)}
              style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(229,62,62,0.08)', alignItems: 'center', justifyContent: 'center' }}
            >
              <Trash2 size={16} color={COLORS.danger} />
            </AnimatedPressable>
          </View>
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Header */}
      <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 16, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.text, fontFamily: 'Nunito_800ExtraBold', letterSpacing: -0.3 }}>
          Contacts
        </Text>
        <Text style={{ fontSize: 13, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', marginTop: 2 }}>
          {contacts.length} saved contacts
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 120, backgroundColor: COLORS.surface }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', padding: 48 }}>
              <View style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: COLORS.primaryMuted, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                <Users size={32} color={COLORS.primary} />
              </View>
              <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold', marginBottom: 8 }}>
                No saved contacts yet
              </Text>
              <Text style={{ fontSize: 14, color: COLORS.textSecondary, fontFamily: 'Nunito_400Regular', textAlign: 'center', maxWidth: 260, marginBottom: 24 }}>
                Save your frequent contacts for quick money transfers
              </Text>
              <AnimatedPressable
                onPress={() => { console.log('[Contacts] Add first contact pressed'); setShowAddModal(true); }}
                style={{ backgroundColor: COLORS.primary, borderRadius: 14, paddingHorizontal: 24, paddingVertical: 12 }}
              >
                <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
                  Add your first contact
                </Text>
              </AnimatedPressable>
            </View>
          }
        />
      )}

      {/* FAB */}
      {contacts.length > 0 && (
        <AnimatedPressable
          onPress={() => { console.log('[Contacts] FAB add contact pressed'); setShowAddModal(true); }}
          style={{
            position: 'absolute',
            bottom: insets.bottom + 90,
            right: 20,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: COLORS.primary,
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(96,187,70,0.4)',
          }}
        >
          <Plus size={24} color={COLORS.white} />
        </AnimatedPressable>
      )}

      {/* Add Contact Modal */}
      <Modal visible={showAddModal} transparent animationType="slide" onRequestClose={() => setShowAddModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: COLORS.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: insets.bottom + 24 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text, fontFamily: 'Nunito_700Bold' }}>
                Add Contact
              </Text>
              <AnimatedPressable onPress={() => setShowAddModal(false)} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.surfaceSecondary, alignItems: 'center', justifyContent: 'center' }}>
                <X size={16} color={COLORS.textSecondary} />
              </AnimatedPressable>
            </View>

            <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
              Full Name
            </Text>
            <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, height: 52, flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <TextInput
                value={newName}
                onChangeText={setNewName}
                placeholder="Contact name"
                placeholderTextColor={COLORS.textTertiary}
                style={{ flex: 1, fontSize: 15, color: COLORS.text, fontFamily: 'Nunito_400Regular' }}
                autoCapitalize="words"
                autoFocus
              />
            </View>

            <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: 'Nunito_600SemiBold', marginBottom: 6 }}>
              eSewa ID / Phone Number
            </Text>
            <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, height: 52, flexDirection: 'row', alignItems: 'center', marginBottom: 24, gap: 10 }}>
              <Phone size={18} color={COLORS.textTertiary} />
              <TextInput
                value={newEsewaId}
                onChangeText={setNewEsewaId}
                placeholder="98XXXXXXXX"
                placeholderTextColor={COLORS.textTertiary}
                style={{ flex: 1, fontSize: 15, color: COLORS.text, fontFamily: 'Nunito_400Regular' }}
                keyboardType="phone-pad"
              />
            </View>

            <AnimatedPressable
              onPress={handleAdd}
              disabled={adding}
              style={{ backgroundColor: COLORS.primary, borderRadius: 14, height: 52, alignItems: 'center', justifyContent: 'center' }}
            >
              {adding ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.white, fontFamily: 'Nunito_700Bold' }}>
                  Save contact
                </Text>
              )}
            </AnimatedPressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
